/**
 * The drying model. Everything here is a pure function of the hourly forecast,
 * so it is easy to unit-test and to explain.
 *
 * Idea: each daylight hour gets a "drying score" 0–100 from
 *   - vapour pressure deficit (how thirsty the air is: the best single signal),
 *   - wind, and
 *   - sun (less cloud = more sun),
 * then rain chance pulls it down, and rain blocks it completely.
 * An hour scoring 75 counts as one "good hour". Each item needs N good hours.
 * These are estimates — the app always says so.
 */

export interface Hour {
  /** Local time "YYYY-MM-DDTHH:00", as Open-Meteo returns with timezone=auto. */
  time: string;
  temp: number;
  rh: number;
  pop: number; // precipitation probability %
  precip: number; // mm in that hour
  wind: number; // km/h
  cloud: number; // %
  uv: number;
  vpd: number; // kPa
  isDay: boolean;
  pm25: number | null; // µg/m³, null when not available
}

export type Spot = "open" | "covered";
export type ItemId = "clothes" | "bedding" | "doll" | "shoes";

export const ITEMS: Record<ItemId, { label: string; need: number; range: string; tip: string }> = {
  clothes: { label: "เสื้อผ้าทั่วไป", need: 3.5, range: "~3–4 ชม.", tip: "" },
  bedding: { label: "ผ้าห่ม / ผ้าปู", need: 6.5, range: "~6–7 ชม.", tip: "ผ้าห่ม: พาดราวให้ลมผ่านสองด้าน กลับด้านช่วงบ่าย" },
  doll: { label: "ตุ๊กตา", need: 9, range: "~8 ชม.ขึ้นไป อาจต้อง 2 วัน", tip: "ตุ๊กตา: บีบน้ำออกให้มากที่สุด ข้างในแห้งช้ากว่าข้างนอก" },
  shoes: { label: "รองเท้า", need: 7, range: "~6–8 ชม.", tip: "รองเท้า: ยัดกระดาษซับน้ำ วางเอียงให้น้ำไหลออก ถ้าเป็นหนังหรือมีกาว อย่าตากแดดจัดนาน" },
};

/** Thai 24-hour PM2.5 standard since 1 June 2023 (National Environment Board). */
export const PM25_STANDARD = 37.5;
const GOOD = 75; // score that counts as one full "good hour"
const USABLE = 35; // below this, an hour is too slow to plan around

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

export function isRain(h: Hour, spot: Spot): boolean {
  return spot === "open" ? h.pop >= 60 || h.precip >= 0.3 : h.precip >= 2;
}

export function score(h: Hour, spot: Spot): number {
  if (!h.isDay || isRain(h, spot)) return 0;
  const vpd = clamp(h.vpd / 2);
  const wind = clamp(h.wind / 15);
  const sun = spot === "open" ? 1 - h.cloud / 100 : 0.2 + 0.4 * (1 - h.cloud / 100);
  const raw = 0.5 * vpd + 0.2 * wind + 0.3 * sun;
  const rainDrag = 1 - (h.pop / 100) * (spot === "open" ? 0.6 : 0.2);
  return Math.round(clamp(raw * rainDrag) * 100);
}

/** Good-hours gained in one hour. */
export const rate = (s: number) => (s < USABLE ? 0 : Math.min(1.3, s / GOOD));

export type HourKind = "fast" | "slow" | "no" | "rain" | "night";
export function hourKind(h: Hour, spot: Spot): HourKind {
  if (!h.isDay) return "night";
  if (isRain(h, spot)) return "rain";
  const s = score(h, spot);
  return s >= 60 ? "fast" : s >= USABLE ? "slow" : "no";
}

export const neededHours = (items: ItemId[]) =>
  Math.max(...(items.length ? items : (["clothes"] as ItemId[])).map((i) => ITEMS[i].need));

export const dayOf = (t: string) => t.slice(0, 10);
export const hourOf = (t: string) => Number(t.slice(11, 13));
const hh = (n: number) => `${String(n % 24).padStart(2, "0")}:00`;

export type Verdict = "great" | "ok" | "beforeRain" | "slow" | "no";

export interface DayPlan {
  date: string;
  verdict: Verdict;
  /** Best window, "HH:00" strings; null when nothing usable. */
  start: string | null;
  end: string | null;
  completes: boolean;
  /** 0–1: how far the slowest item gets in the window. */
  progress: number;
  avgScore: number;
  /** First rain hour after the window starts (that day). */
  rainAt: { time: string; pop: number } | null;
  pm25: number | null; // average over the window
  uvHigh: boolean;
}

/**
 * Best window in one day for items needing `need` good hours.
 * `fromHour` skips hours already past (for today).
 */
export function planDay(dayHours: Hour[], need: number, spot: Spot, fromHour = 0): DayPlan {
  const date = dayHours[0] ? dayOf(dayHours[0].time) : "";
  const hours = dayHours.filter((h) => hourOf(h.time) >= fromHour);
  const scores = hours.map((h) => score(h, spot));

  // Contiguous runs of usable hours.
  const runs: [number, number][] = [];
  let i = 0;
  while (i < hours.length) {
    if (scores[i] >= USABLE) {
      let j = i;
      while (j + 1 < hours.length && scores[j + 1] >= USABLE) j++;
      runs.push([i, j]);
      i = j + 1;
    } else i++;
  }

  type Cand = { s: number; e: number; got: number; completes: boolean };
  let best: Cand | null = null;
  for (const [rs, re] of runs) {
    for (let s = rs; s <= re; s++) {
      let got = 0;
      let e = s;
      for (; e <= re; e++) {
        got += rate(scores[e]);
        if (got >= need) break;
      }
      const completes = got >= need;
      const c: Cand = { s, e: Math.min(e, re), got, completes };
      // Prefer: completes > more drying; then the earlier finish; then the earlier start.
      if (
        !best ||
        (c.completes && !best.completes) ||
        (c.completes === best.completes && !c.completes && c.got > best.got + 1e-9) ||
        (c.completes && best.completes && c.e < best.e)
      ) best = c;
    }
  }

  const rainIdx = hours.findIndex((h, k) => (best ? k >= best.s : true) && h.isDay && isRain(h, spot));
  const rainAt = rainIdx >= 0 ? { time: hours[rainIdx].time, pop: hours[rainIdx].pop } : null;

  if (!best) {
    return { date, verdict: "no", start: null, end: null, completes: false, progress: 0, avgScore: 0, rainAt, pm25: null, uvHigh: false };
  }
  const win = hours.slice(best.s, best.e + 1);
  const winScores = scores.slice(best.s, best.e + 1);
  const avgScore = Math.round(winScores.reduce((a, b) => a + b, 0) / winScores.length);
  const pms = win.map((h) => h.pm25).filter((v): v is number => v !== null);
  const pm25 = pms.length ? Math.round((pms.reduce((a, b) => a + b, 0) / pms.length) * 10) / 10 : null;
  const progress = Math.min(1, best.got / need);
  // Rain within ~2 hours after the clothes should be dry: say "bring it in before the rain".
  const rainSoonAfter = rainAt !== null && hourOf(rainAt.time) - (hourOf(win[win.length - 1].time) + 1) <= 2;

  const verdict: Verdict = best.completes
    ? rainSoonAfter ? "beforeRain" : avgScore >= 60 ? "great" : "ok"
    : progress >= 0.6 ? "slow" : "no";

  return {
    date,
    verdict,
    start: hh(hourOf(win[0].time)),
    end: hh(hourOf(win[win.length - 1].time) + 1),
    completes: best.completes,
    progress,
    avgScore,
    rainAt,
    pm25,
    uvHigh: win.some((h) => h.uv >= 8),
  };
}

export function groupByDay(hours: Hour[]): Hour[][] {
  const map = new Map<string, Hour[]>();
  for (const h of hours) map.set(dayOf(h.time), [...(map.get(dayOf(h.time)) ?? []), h]);
  return [...map.values()];
}

export function planWeek(hours: Hour[], need: number, spot: Spot, now: string): DayPlan[] {
  const today = dayOf(now);
  return groupByDay(hours)
    .filter((d) => dayOf(d[0].time) >= today)
    .map((d) => planDay(d, need, spot, dayOf(d[0].time) === today ? hourOf(now) : 0));
}

/** Next rain from now on (within 24 h), for the "bring it in" warning. */
export function nextRain(hours: Hour[], spot: Spot, now: string): { time: string; pop: number } | null {
  const upcoming = hours.filter((h) => h.time >= now.slice(0, 13) + ":00").slice(0, 24);
  const r = upcoming.find((h) => isRain(h, spot));
  return r ? { time: r.time, pop: r.pop } : null;
}

export type PmLevel = "ok" | "high" | "veryHigh";
export const pmLevel = (v: number | null): PmLevel => (v === null || v <= PM25_STANDARD ? "ok" : v <= 75 ? "high" : "veryHigh");

/* ---------- "I've hung it out" tracking ---------- */

export interface Tracking {
  /** 0–1 progress so far. */
  progress: number;
  /** When it should be dry, local "YYYY-MM-DDTHH:00", or null if not within the forecast. */
  doneAt: string | null;
  /** Rain expected before it's dry. */
  rainBefore: { time: string; pop: number } | null;
  /** It got dark before it was dry: bring it in and continue tomorrow. */
  overnight: boolean;
}

/** `startedAt` and `now` are local "YYYY-MM-DDTHH:MM". Returns doneAt as "YYYY-MM-DDTHH:MM". */
export function track(hours: Hour[], need: number, spot: Spot, startedAt: string, now: string): Tracking {
  const toMin = (t: string) => Date.UTC(+t.slice(0, 4), +t.slice(5, 7) - 1, +t.slice(8, 10), +t.slice(11, 13), +(t.slice(14, 16) || 0)) / 60000;
  const fromMin = (m: number) => new Date(m * 60000).toISOString().slice(0, 16);
  const start = toMin(startedAt);
  const nowM = toMin(now);
  let got = 0;
  let doneAt: string | null = null;
  let rainBefore: Tracking["rainBefore"] = null;
  let overnight = false;
  for (const h of hours) {
    const h0 = toMin(h.time);
    const h1 = h0 + 60;
    if (h1 <= start) continue;
    const from = Math.max(h0, start);
    const r = rate(score(h, spot)); // good-hours per hour
    if (h0 >= nowM) {
      // future hour: check for night and rain before it is dry
      if (!h.isDay) overnight = true;
      if (!rainBefore && isRain(h, spot)) rainBefore = { time: h.time, pop: h.pop };
    }
    const gain = (r * (h1 - from)) / 60;
    if (got + gain >= need) {
      const mins = r > 0 ? ((need - got) / r) * 60 : 0;
      doneAt = fromMin(from + mins);
      got = need;
      break;
    }
    got += gain;
  }
  // progress so far = drying up to now only
  let sofar = 0;
  for (const h of hours) {
    const h0 = toMin(h.time);
    const from = Math.max(h0, start);
    const to = Math.min(h0 + 60, nowM);
    if (to > from) sofar += (rate(score(h, spot)) * (to - from)) / 60;
  }
  return {
    progress: Math.min(1, sofar / need),
    doneAt,
    rainBefore,
    overnight: overnight && (!doneAt || doneAt.slice(0, 10) !== startedAt.slice(0, 10)),
  };
}
