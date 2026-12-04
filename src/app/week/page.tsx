"use client";

import Link from "next/link";
import { BackIcon } from "@/components/Art";
import { Footer } from "@/components/Footer";
import { ITEMS, neededHours, planWeek, pmLevel, type Verdict } from "@/lib/dry";
import { useSettings } from "@/lib/store";
import { relDay } from "@/lib/thai";
import { useForecast } from "@/lib/useForecast";

const PILL: Record<Verdict, { text: string; bg: string; fg: string }> = {
  great: { text: "ตากได้", bg: "var(--good-soft)", fg: "#0E5E3C" },
  ok: { text: "แห้งช้าแต่ทัน", bg: "var(--good-soft)", fg: "#0E5E3C" },
  beforeRain: { text: "รีบเก็บก่อนฝน", bg: "#FCEFCF", fg: "#7A5200" },
  slow: { text: "แห้งช้า", bg: "#FCEFCF", fg: "#7A5200" },
  no: { text: "อย่าตาก", bg: "#E1EAF5", fg: "#234E7E" },
};

export default function Week() {
  const s = useSettings();
  const { data, error } = useForecast(s.place);
  const need = neededHours(s.items);
  const week = data ? planWeek(data.hours, need, s.spot, data.now) : [];
  // Best day: completes, highest average score.
  const best = week.filter((d) => d.completes).sort((a, b) => b.avgScore - a.avgScore)[0];

  return (
    <>
      <header className="top">
        <Link href="/" className="icon-btn" aria-label="กลับ"><BackIcon /></Link>
        <div className="grow">
          <h1>7 วันข้างหน้า</h1>
          <span className="sub">{s.place?.name ?? "ยังไม่ได้เลือกที่"} · {s.items.map((i) => ITEMS[i].label).join(" + ")}</span>
        </div>
      </header>

      {!s.place && <div className="pad"><Link href="/settings/" className="btn primary">เลือกตำแหน่งก่อน</Link></div>}
      {error && <div className="pad"><p className="note warn">{error}</p></div>}

      {best && data && (
        <section className="pad" style={{ marginTop: 6 }}>
          <div className="card" style={{ background: "var(--good)", color: "#fff", border: 0 }}>
            <span className="small" style={{ color: "#CDEFE0" }}>วันที่ดีที่สุด{best.verdict === "great" ? "ของสัปดาห์" : ""}</span>
            <strong style={{ display: "block", fontSize: 19 }}>{relDay(best.date, data.now)} · {best.start}–{best.end}</strong>
            <span className="small" style={{ color: "#CDEFE0" }}>
              {s.items.some((i) => i !== "clothes") ? "เหมาะกับของที่แห้งช้า เช่น ผ้าห่ม ตุ๊กตา รองเท้า" : "แดดดี ลมดี ผ้าแห้งเร็ว"}
            </span>
          </div>
        </section>
      )}

      {data && (
        <section className="pad" style={{ marginTop: 12 }}>
          <div className="card" style={{ padding: "4px 16px" }}>
            {week.map((d) => {
              const p = PILL[d.verdict];
              return (
                <div key={d.date} className="list-row" style={{ alignItems: "center" }}>
                  <span style={{ width: 82, fontWeight: 600, fontSize: 14 }}>{relDay(d.date, data.now)}</span>
                  <span className="grow small muted">
                    {d.start ? `${d.start}–${d.end}` : d.rainAt ? "ฝนเกือบทั้งวัน" : "ไม่มีช่วงที่ดี"}
                    {d.start && d.rainAt ? ` · ฝน ${d.rainAt.time.slice(11, 16)}` : ""}
                    {data.pmAvailable && pmLevel(d.pm25) !== "ok" ? " · ฝุ่นสูง" : ""}
                  </span>
                  <span className="pill" style={{ background: p.bg, color: p.fg }}>{p.text}</span>
                </div>
              );
            })}
          </div>
          <p className="small muted" style={{ margin: "8px 4px 0" }}>
            วันไกลๆ พยากรณ์คลาดเคลื่อนได้มากขึ้น เช็กอีกครั้งตอนเช้าของวันนั้น{data.pmAvailable ? " · ข้อมูลฝุ่นพยากรณ์ได้ไม่เกิน 7 วัน" : ""}
          </p>
        </section>
      )}

      <div className="bottom"><Footer /></div>
    </>
  );
}
