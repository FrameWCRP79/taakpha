import { describe, expect, it } from "vitest";
import { hourKind, neededHours, nextRain, planDay, planWeek, pmLevel, score, track, type Hour } from "../dry";

/** A day from 06:00 to 19:00 with sunny, dry, breezy hours unless overridden. */
function day(date: string, over: Record<number, Partial<Hour>> = {}): Hour[] {
  return Array.from({ length: 24 }, (_, h) => ({
    time: `${date}T${String(h).padStart(2, "0")}:00`,
    temp: 32, rh: 50, pop: 5, precip: 0, wind: 12, cloud: 20, uv: 6, vpd: 2.0,
    isDay: h >= 6 && h <= 18, pm25: 20,
    ...over[h],
  }));
}

describe("score", () => {
  it("is high on a sunny, dry, breezy hour", () => {
    expect(score(day("2026-12-04")[11], "open")).toBeGreaterThanOrEqual(80);
  });
  it("is zero at night and in rain", () => {
    const d = day("2026-12-04", { 12: { pop: 70 } });
    expect(score(d[2], "open")).toBe(0);
    expect(score(d[12], "open")).toBe(0);
    expect(hourKind(d[12], "open")).toBe("rain");
  });
  it("a covered spot tolerates light rain", () => {
    const h = day("2026-12-04", { 12: { pop: 70, precip: 0.5 } })[12];
    expect(score(h, "covered")).toBeGreaterThan(0);
  });
});

describe("planDay", () => {
  it("finds an early window on a good day", () => {
    const p = planDay(day("2026-12-04"), neededHours(["clothes"]), "open");
    expect(p.verdict).toBe("great");
    expect(p.start).toBe("06:00");
    expect(p.completes).toBe(true);
  });

  it("warns when rain comes right after the window", () => {
    const rainy = Object.fromEntries([15, 16, 17, 18].map((h) => [h, { pop: 80, precip: 1 }]));
    const p = planDay(day("2026-12-04", rainy), neededHours(["clothes"]), "open", 9);
    expect(p.completes).toBe(true);
    expect(p.start).toBe("09:00");
    expect(p.rainAt?.time).toBe("2026-12-04T15:00");
    expect(p.verdict).toBe("beforeRain");
  });

  it("says no when it rains all day", () => {
    const allRain = Object.fromEntries(Array.from({ length: 24 }, (_, h) => [h, { pop: 90, precip: 2 }]));
    const p = planDay(day("2026-12-04", allRain), 3.5, "open");
    expect(p.verdict).toBe("no");
    expect(p.start).toBeNull();
  });

  it("dolls need longer than clothes, so a short window is 'slow' for them", () => {
    const rainy = Object.fromEntries([6, 7, 8, 14, 15, 16, 17, 18].map((h) => [h, { pop: 90 }]));
    const d = day("2026-12-04", rainy); // usable 09–14 only
    expect(planDay(d, neededHours(["clothes"]), "open").completes).toBe(true);
    const doll = planDay(d, neededHours(["clothes", "doll"]), "open");
    expect(doll.completes).toBe(false);
    expect(["slow", "no"]).toContain(doll.verdict);
  });

  it("averages PM2.5 over the window and flags it against the Thai standard", () => {
    const dusty = Object.fromEntries(Array.from({ length: 24 }, (_, h) => [h, { pm25: 60 }]));
    const p = planDay(day("2026-12-04", dusty), 3.5, "open");
    expect(p.pm25).toBe(60);
    expect(pmLevel(p.pm25)).toBe("high");
    expect(pmLevel(30)).toBe("ok");
    expect(pmLevel(80)).toBe("veryHigh");
  });
});

describe("planWeek / nextRain", () => {
  it("skips past hours today and plans following days", () => {
    const hours = [...day("2026-12-04"), ...day("2026-12-05")];
    const week = planWeek(hours, 3.5, "open", "2026-12-04T13:20");
    expect(week).toHaveLength(2);
    expect(week[0].start).toBe("13:00");
    expect(week[1].start).toBe("06:00");
  });
  it("finds the next rain from now", () => {
    const hours = day("2026-12-04", { 16: { pop: 75 } });
    expect(nextRain(hours, "open", "2026-12-04T10:05")).toEqual({ time: "2026-12-04T16:00", pop: 75 });
  });
});

describe("track (hung out)", () => {
  it("estimates when clothes are dry", () => {
    const t = track(day("2026-12-04"), 3.5, "open", "2026-12-04T09:00", "2026-12-04T10:00");
    expect(t.progress).toBeGreaterThan(0.2);
    expect(t.doneAt?.slice(0, 13)).toBe("2026-12-04T12"); // 87-score hours: ~3 h for 3.5 good hours
    expect(t.rainBefore).toBeNull();
  });
  it("warns about rain before they're dry", () => {
    const t = track(day("2026-12-04", { 11: { pop: 80 } }), 3.5, "open", "2026-12-04T09:30", "2026-12-04T10:00");
    expect(t.rainBefore?.time).toBe("2026-12-04T11:00");
  });
  it("notices when drying runs into the night", () => {
    const hours = [...day("2026-12-04"), ...day("2026-12-05")];
    const t = track(hours, 9, "open", "2026-12-04T16:00", "2026-12-04T16:30");
    expect(t.overnight).toBe(true);
  });
});
