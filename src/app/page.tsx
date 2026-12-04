"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Clothesline, PinIcon, RainCloud, Sun } from "@/components/Art";
import { Footer } from "@/components/Footer";
import { InstallGuide } from "@/components/InstallGuide";
import { ItemPicker, PlacePicker } from "@/components/Pickers";
import {
  ITEMS, PM25_STANDARD, dayOf, hourKind, hourOf, neededHours, nextRain, planWeek, pmLevel, score, track,
  type DayPlan, type Hour, type ItemId, type Verdict,
} from "@/lib/dry";
import { downloadReminder } from "@/lib/ics";
import { saveSettings, useSettings } from "@/lib/store";
import { clock, longDay, minus, relDay } from "@/lib/thai";
import { useForecast } from "@/lib/useForecast";

const VERDICT: Record<Verdict, { title: string; color: string; mood: "happy" | "meh" | "sad" }> = {
  great: { title: "ตากได้!", color: "var(--good)", mood: "happy" },
  ok: { title: "ตากได้ แห้งช้าหน่อย", color: "var(--good)", mood: "happy" },
  beforeRain: { title: "ตากได้ แต่เก็บก่อนฝน", color: "#9A5B00", mood: "meh" },
  slow: { title: "แห้งไม่ทัน", color: "#9A5B00", mood: "meh" },
  no: { title: "อย่าตาก", color: "#234E7E", mood: "sad" },
};
const KIND_COLOR = { fast: "var(--good)", slow: "var(--slow)", no: "#C9DCEA", rain: "var(--rain)", night: "#C9DCEA" };

const itemsLabel = (ids: ItemId[]) => ids.map((i) => ITEMS[i].label).join(" + ");
const slowest = (ids: ItemId[]) => ids.reduce((a, b) => (ITEMS[b].need > ITEMS[a].need ? b : a), ids[0] ?? "clothes");

export default function Today() {
  const s = useSettings();
  const { data, error, loading, refresh } = useForecast(s.place);

  if (!s.place) return <Welcome />;

  const need = neededHours(s.items);
  return (
    <>
      <header className="top" style={{ justifyContent: "space-between" }}>
        <span className="row" style={{ gap: 10 }}>
          <Link href="/settings/" className="chip" style={{ textDecoration: "none", color: "var(--ink)" }}><PinIcon />{s.place.name}</Link>
          <Link href="/howto/" className="small" style={{ fontWeight: 600 }} aria-label="วิธีใช้">?</Link>
        </span>
        <button type="button" className="link" onClick={refresh} disabled={loading} style={{ color: "var(--mute)", fontWeight: 400 }}>
          {loading ? "กำลังอัปเดต…" : data ? `อัปเดต ${new Date(data.fetchedAt).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })} ↻` : ""}
        </button>
      </header>
      {error && <div className="pad"><p className="note warn">{error}{data ? " · แสดงข้อมูลล่าสุดที่มี" : ""}</p></div>}
      {!data ? (
        !error && <p className="pad muted" style={{ paddingTop: 40, textAlign: "center" }}>กำลังดูท้องฟ้า…</p>
      ) : (
        <TodayView hours={data.hours} now={data.now} need={need} pmAvailable={data.pmAvailable} />
      )}
    </>
  );
}

function TodayView({ hours, now, need, pmAvailable }: { hours: Hour[]; now: string; need: number; pmAvailable: boolean }) {
  const s = useSettings();
  const week = useMemo(() => planWeek(hours, need, s.spot, now), [hours, need, s.spot, now]);
  const today = week[0];
  // After ~16:00 with nothing left today, today's question is really about tomorrow.
  const lateNoWindow = today && !today.start && hourOf(now) >= 16;
  const hero: DayPlan | undefined = lateNoWindow ? week[1] : today;
  const heroDay = hero ? relDay(hero.date, now) : "";
  const rain = nextRain(hours, s.spot, now);
  // "no" with a short usable window reads better as "won't dry in time".
  const v = !hero ? VERDICT.no : hero.verdict === "no" && hero.start ? VERDICT.slow : VERDICT[hero.verdict];
  const nextGood = week.slice(1).find((d) => d.verdict === "great" || d.verdict === "ok");
  const dayHours = hours.filter((h) => dayOf(h.time) === (hero?.date ?? dayOf(now)) && h.isDay);
  const tips = s.items.map((i) => ITEMS[i].tip).filter(Boolean);
  const pm = hero?.pm25 ?? null;
  const nowHour = hours.find((h) => h.time === now.slice(0, 13) + ":00");

  return (
    <>
      {s.hungAt && <Tracking hours={hours} now={now} />}

      <section className="pad" style={{ position: "relative", paddingTop: 6 }}>
        <div aria-hidden="true" style={{ position: "absolute", right: -6, top: -8 }}>
          {hero && hero.verdict !== "no" ? <Sun /> : <RainCloud />}
        </div>
        <p className="muted" style={{ fontSize: 15 }}>{heroDay}ตากผ้าได้ไหม</p>
        <h1 className="verdict" style={{ color: v.color, maxWidth: 270 }}>{v.title}</h1>
        {hero?.start ? (
          <p style={{ fontSize: 17, marginTop: 6, maxWidth: 270 }}>
            ช่วงดีสุด <strong>{hero.start}–{hero.end}</strong>
            <br />
            <span className="small muted">
              {hero.completes ? `${itemsLabel(s.items)} น่าจะแห้งในช่วงนี้` : `ได้ราว ${Math.round(hero.progress * 100)}% ของที่${ITEMS[slowest(s.items)].label}ต้องการ`}
            </span>
          </p>
        ) : (
          <p style={{ fontSize: 16, marginTop: 6, maxWidth: 270 }}>{lateNoWindow ? "" : hero?.date === dayOf(now) && hourOf(now) >= 9 ? "ช่วงที่เหลือของวันนี้ ผ้าไม่น่าจะแห้งทัน" : "ทั้งวันไม่มีช่วงที่ผ้าจะแห้งได้ดี"}</p>
        )}
      </section>

      <section className="pad stack" style={{ marginTop: 14 }}>
        {rain && (hero?.date === dayOf(now) || dayOf(rain.time) === hero?.date) && hero?.verdict !== "no" && (
          <div className="note warn stack" style={{ gap: 4 }}>
            <strong style={{ fontSize: 15 }}>ฝนน่าจะมาราว {clock(rain.time)}{dayOf(rain.time) !== dayOf(now) ? ` (${relDay(rain.time, now)})` : ""} · โอกาส {rain.pop}%</strong>
            <span>เก็บผ้าก่อน {clock(minus(rain.time, 30))} นะ</span>
            <button type="button" className="btn sm" style={{ alignSelf: "flex-start", marginTop: 4 }}
              onClick={() => downloadReminder("เก็บผ้า! ฝนกำลังมา", minus(rain.time, 30), 0, `พยากรณ์: ฝนราว ${clock(rain.time)} โอกาส ${rain.pop}%`)}>
              ตั้งเตือนเก็บผ้า {clock(minus(rain.time, 30))}
            </button>
          </div>
        )}
        {pmAvailable && pmLevel(pm) !== "ok" && (
          <div className="note warn">
            <strong>ฝุ่น PM2.5 สูง (เฉลี่ยราว {pm} มคก./ลบ.ม.</strong> เกินค่ามาตรฐาน {PM25_STANDARD})
            <br />ผ้าอาจมีฝุ่นและกลิ่นติด {s.spot === "open" ? "ตากระเบียงมีหลังคาหรือในร่มจะดีกว่า" : "ปิดหน้าต่างด้านที่ลมพัดเข้า"}
          </div>
        )}
        {hero?.uvHigh && hero.verdict !== "no" && (
          <p className="note">แดดแรงมากช่วงเที่ยง (UV สูง) เสื้อสีเข้มกลับด้านก่อนตาก หรือตากในที่ร่ม กันสีซีด</p>
        )}
        {hero && (hero.verdict === "no" || hero.verdict === "slow") && (
          <div className="card stack" style={{ gap: 6 }}>
            <h2>แผนสำรอง</h2>
            {nextGood ? (
              <p className="small">รอได้ไหม? <strong>{relDay(nextGood.date, now)} {nextGood.start}–{nextGood.end}</strong> ตากแล้วแห้งทัน</p>
            ) : (
              <p className="small">7 วันนี้ไม่มีวันที่ตากกลางแจ้งแล้วแห้งทัน</p>
            )}
            <p className="small muted">ถ้าจำเป็น: ตากในร่ม เปิดพัดลม ให้ผ้าห่างกัน ปั่นหมาดนานขึ้น ผ้าบางใช้ราว 6–8 ชม. (ประมาณการ)</p>
          </div>
        )}
        {tips.length > 0 && (
          <ul className="small muted" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.7 }}>
            {tips.map((t) => <li key={t}>{t}</li>)}
          </ul>
        )}
      </section>

      <section className="pad" style={{ marginTop: 12 }}>
        <div className="card stack" style={{ gap: 8 }}>
          <div className="between"><h2>ตากอะไรบ้าง</h2><span className="small muted">เลือกได้หลายอย่าง</span></div>
          <ItemPicker compact />
        </div>
      </section>

      {dayHours.length > 0 && <HourChart hours={dayHours} now={now} />}

      {nowHour && (
        <section className="pad" style={{ marginTop: 12, display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 6 }}>
          {[["ฝน", `${nowHour.pop}%`], ["ความชื้น", `${nowHour.rh}%`], ["ลม", `${Math.round(nowHour.wind)} กม./ชม.`], ["อุณหภูมิ", `${Math.round(nowHour.temp)}°`]].map(([k, val]) => (
            <div key={k} className="card" style={{ padding: "8px 4px", textAlign: "center" }}>
              <span className="small muted" style={{ fontSize: 11, display: "block" }}>{k} ตอนนี้</span>
              <strong style={{ fontSize: 15 }}>{val}</strong>
            </div>
          ))}
        </section>
      )}

      <div className="bottom stack">
        <div className="row" style={{ flexWrap: "nowrap", alignItems: "flex-end" }}>
          <Clothesline mood={s.hungAt ? "happy" : v.mood} />
          {!s.hungAt ? (
            <button type="button" className="btn big primary" style={{ flex: 1 }}
              onClick={() => saveSettings({ hungAt: now, hungItems: s.items })}>ตากแล้ว!</button>
          ) : (
            <span className="small muted" style={{ flex: 1, paddingBottom: 16 }}>กำลังตาก{itemsLabel(s.hungItems)}</span>
          )}
        </div>
        <Link href="/week/" className="btn">ดู 7 วันข้างหน้า</Link>
        <InstallGuide variant="card" />
        <Footer />
      </div>
    </>
  );
}

function HourChart({ hours, now }: { hours: Hour[]; now: string }) {
  const { spot } = useSettings();
  const nowH = now.slice(0, 13) + ":00";
  return (
    <section className="pad" style={{ marginTop: 12 }}>
      <div className="card stack" style={{ gap: 8 }}>
        <div className="between"><h2>รายชั่วโมง · {longDay(hours[0].time)}</h2><span className="small muted">สูง = แห้งเร็ว</span></div>
        <div className="bars" style={{ gridTemplateColumns: `repeat(${hours.length}, minmax(0, 1fr))` }}>
          {hours.map((h) => {
            const k = hourKind(h, spot);
            const sc = score(h, spot);
            return (
              <span key={h.time} title={`${clock(h.time)} คะแนน ${sc}`}
                style={{ height: `${k === "rain" ? 14 : Math.max(6, sc)}%`, background: KIND_COLOR[k], opacity: h.time < nowH ? 0.35 : 1, outline: h.time === nowH ? "2px solid var(--ink)" : undefined, outlineOffset: 1 }} />
            );
          })}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${hours.length}, minmax(0, 1fr))`, gap: 3, fontSize: 10, textAlign: "center" }} className="muted">
          {hours.map((h) => <span key={h.time}>{hourOf(h.time) % 2 === 0 ? hourOf(h.time) : ""}</span>)}
        </div>
        <div className="row small muted" style={{ gap: "4px 12px" }}>
          <span className="row" style={{ gap: 5 }}><i style={{ width: 10, height: 10, borderRadius: 3, background: "var(--good)" }} />แห้งไว</span>
          <span className="row" style={{ gap: 5 }}><i style={{ width: 10, height: 10, borderRadius: 3, background: "var(--slow)" }} />แห้งช้า</span>
          <span className="row" style={{ gap: 5 }}><i style={{ width: 10, height: 10, borderRadius: 3, background: "var(--rain)" }} />ฝน</span>
        </div>
      </div>
    </section>
  );
}

function Tracking({ hours, now }: { hours: Hour[]; now: string }) {
  const s = useSettings();
  const ids = s.hungItems.length ? s.hungItems : s.items;
  const t = track(hours, neededHours(ids), s.spot, s.hungAt!, now);
  const done = t.progress >= 1;
  const collectBy = t.rainBefore ? minus(t.rainBefore.time, 30) : null;
  return (
    <section className="pad" style={{ marginTop: 6 }}>
      <div className="card strong stack" style={{ gap: 8 }}>
        <div className="between" style={{ alignItems: "center" }}>
          <h2>{done ? "น่าจะแห้งแล้ว!" : `กำลังตาก · ${itemsLabel(ids)}`}</h2>
          <span className="small muted">ตั้งแต่ {clock(s.hungAt!)}</span>
        </div>
        <div className="progress" role="progressbar" aria-valuenow={Math.round(t.progress * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="ความแห้งโดยประมาณ">
          <i style={{ width: `${Math.round(t.progress * 100)}%` }} />
        </div>
        {!done && t.doneAt && !t.overnight && <p className="small">น่าจะแห้งราว <strong>{clock(t.doneAt)}</strong>{dayOf(t.doneAt) !== dayOf(now) ? ` (${relDay(t.doneAt, now)})` : ""}</p>}
        {!done && t.overnight && <p className="small">วันนี้ไม่ทันแห้ง เก็บเข้าบ้านก่อนมืด แล้วตากต่อพรุ่งนี้เช้า</p>}
        {!done && !t.doneAt && !t.overnight && <p className="small">ช่วงพยากรณ์ที่มี ผ้ายังไม่ทันแห้ง</p>}
        {!done && t.rainBefore && (
          <p className="note warn">ฝนน่าจะมาราว {clock(t.rainBefore.time)} (โอกาส {t.rainBefore.pop}%) ก่อนผ้าแห้ง เก็บก่อน {clock(collectBy!)}</p>
        )}
        <div className="row">
          <button type="button" className="btn sm dark" onClick={() => saveSettings({ hungAt: null, hungItems: [] })}>เก็บผ้าแล้ว</button>
          {!done && (collectBy || t.doneAt) && (
            <button type="button" className="btn sm" onClick={() => collectBy
              ? downloadReminder("เก็บผ้า! ฝนกำลังมา", collectBy, 0, "จากแอปตากผ้าได้ไหม")
              : downloadReminder("ผ้าน่าจะแห้งแล้ว", t.doneAt!, 0, "จากแอปตากผ้าได้ไหม")}>
              ตั้งเตือน {clock(collectBy ?? t.doneAt!)}
            </button>
          )}
        </div>
        <span className="small muted">เวลาแห้งเป็นการประมาณจากพยากรณ์ ขึ้นกับความหนาผ้าและการปั่นหมาด</span>
      </div>
    </section>
  );
}

function Welcome() {
  return (
    <>
      <header className="top" style={{ paddingTop: 22 }}>
        <div className="grow">
          <span className="sub">ดูพยากรณ์จริง ไม่ต้องเดาท้องฟ้า</span>
          <h1 style={{ fontSize: 28 }}>ตากผ้าได้ไหม</h1>
          <Link href="/howto/" className="small" style={{ fontWeight: 600 }}>? วิธีใช้</Link>
        </div>
        <Sun size={84} />
      </header>
      <section className="pad stack" style={{ marginTop: 8 }}>
        <div className="card stack" style={{ gap: 8 }}>
          <h2>ช่วยอะไรได้บ้าง</h2>
          <ul className="small" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.8, color: "var(--ink-2)" }}>
            <li>บอกช่วงเวลาที่ตากแล้วแห้งเร็วที่สุดของวัน</li>
            <li>เตือนก่อนฝนมา และตั้งเตือนเก็บผ้าลงปฏิทินมือถือได้</li>
            <li>เตือนฝุ่น PM2.5 ที่ทำให้ผ้ามีกลิ่นและฝุ่นติด</li>
            <li>กด “ตากแล้ว!” แล้วดูว่าผ้าน่าจะแห้งกี่โมง</li>
            <li>ไม่ต้องสมัคร ไม่มีโฆษณา</li>
          </ul>
        </div>
        <div className="card stack">
          <h2>ตากผ้าที่ไหน</h2>
          <PlacePicker />
        </div>
      </section>
      <div className="bottom"><Footer /></div>
    </>
  );
}
