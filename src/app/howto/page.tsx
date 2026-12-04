"use client";

import Link from "next/link";
import { BackIcon, Clothesline } from "@/components/Art";
import { Footer } from "@/components/Footer";
import { InstallGuide } from "@/components/InstallGuide";

const STEPS: [string, string][] = [
  ["เลือกที่ตากผ้า", "กด “ใช้ตำแหน่งปัจจุบัน” หรือพิมพ์ชื่อเขต / อำเภอ ทำครั้งเดียว แอปจำไว้ให้"],
  ["เลือกว่าวันนี้ตากอะไร", "เสื้อผ้า ผ้าห่ม ตุ๊กตา รองเท้า เลือกได้หลายอย่าง แอปจะหาช่วงตามของที่แห้งช้าที่สุด"],
  ["ดูคำตอบตัวใหญ่", "“ตากได้!” พร้อมช่วงเวลาที่ดีที่สุด หรือ “อย่าตาก” พร้อมแผนสำรองว่าวันไหนดีกว่า"],
  ["ตั้งเตือนก่อนฝน", "ถ้ามีฝน แตะ “ตั้งเตือนเก็บผ้า” จะได้ไฟล์นัดหมายไปเพิ่มในปฏิทินมือถือ มือถือจะเด้งเตือนเอง"],
  ["ตากแล้วกด “ตากแล้ว!”", "แอปจะบอกว่าผ้าน่าจะแห้งกี่โมง และเตือนถ้าฝนจะมาก่อนผ้าแห้ง เก็บแล้วกด “เก็บผ้าแล้ว”"],
  ["วางแผนผ้าห่มหรือตุ๊กตา", "เปิด “7 วันข้างหน้า” ดูวันที่แดดยาวที่สุด เหมาะกับของที่แห้งช้า"],
];

const COLORS: [string, string, string][] = [
  ["var(--good)", "เขียว", "แห้งเร็ว ตากได้เลย"],
  ["var(--slow)", "เหลือง", "แห้งได้แต่ช้า"],
  ["var(--rain)", "ฟ้า", "ฝน อย่าตาก"],
];

const FAQ: [string, string][] = [
  ["แม่นแค่ไหน", "ใช้พยากรณ์อากาศจริงรายชั่วโมงจาก Open-Meteo แต่พยากรณ์ฝนเป็น “โอกาส” ไม่ใช่สิ่งที่แน่นอน และเวลาแห้งเป็นการประมาณ ขึ้นกับความหนาผ้าและการปั่นหมาด"],
  ["ทำไมแดดออกแต่บอกว่าแห้งช้า", "ความชื้นสูงหรือไม่มีลม ผ้าจะแห้งช้าแม้แดดออก แอปดูทั้งความแห้งของอากาศ ลม แดด และโอกาสฝนรวมกัน"],
  ["เตือนฝุ่น PM2.5 คืออะไร", "ถ้าค่าฝุ่นช่วงที่ตากสูงกว่ามาตรฐานไทย (37.5 มคก./ลบ.ม. เฉลี่ย 24 ชม.) ผ้าอาจมีฝุ่นและกลิ่นติด แนะนำให้ตากในที่มีหลังคา"],
  ["ตากระเบียงมีหลังคาต่างกันยังไง", "เลือกในหน้าตั้งค่า แอปจะไม่นับฝนปรอยเป็นปัญหา แต่คิดว่าโดนแดดน้อยลง"],
  ["ข้อมูลตำแหน่งไปไหน", "ใช้ขอพยากรณ์อย่างเดียว ปัดตำแหน่งเหลือระดับประมาณ 1 กม. และเก็บไว้ในเครื่องนี้ ไม่มีบัญชีหรือ server ของแอป"],
];

export default function HowTo() {
  return (
    <>
      <header className="top">
        <Link href="/" className="icon-btn" aria-label="กลับ"><BackIcon /></Link>
        <h1 className="grow">วิธีใช้</h1>
      </header>

      <section className="pad stack" style={{ marginTop: 6 }}>
        <div className="card row" style={{ flexWrap: "nowrap" }}>
          <Clothesline />
          <p className="small" style={{ lineHeight: 1.6 }}>เปิดแอปตอนเช้าก่อนซักผ้า ดูว่าวันนี้ตากได้ไหม ช่วงไหนแห้งเร็วสุด แล้วตั้งเตือนก่อนฝนมา</p>
        </div>

        <ol className="card" style={{ listStyle: "none", margin: 0, paddingTop: 4, paddingBottom: 4 }}>
          {STEPS.map(([t, d], i) => (
            <li key={t} className="list-row" style={{ alignItems: "flex-start" }}>
              <span className="avatar" style={{ background: "var(--brand)", color: "#fff", fontSize: 14 }}>{i + 1}</span>
              <span className="stack" style={{ gap: 2 }}>
                <strong style={{ fontSize: 15 }}>{t}</strong>
                <span className="small" style={{ color: "var(--ink-2)" }}>{d}</span>
              </span>
            </li>
          ))}
        </ol>

        <div className="card stack" style={{ gap: 8 }}>
          <h2>อ่านกราฟรายชั่วโมง</h2>
          {COLORS.map(([c, name, meaning]) => (
            <div key={name} className="row" style={{ flexWrap: "nowrap" }}>
              <i style={{ width: 14, height: 14, borderRadius: 4, background: c, flex: "none" }} />
              <span className="small"><strong>{name}</strong> · {meaning}</span>
            </div>
          ))}
          <p className="small muted">แท่งยิ่งสูง ยิ่งแห้งเร็ว แท่งที่มีกรอบดำคือชั่วโมงตอนนี้</p>
        </div>

        <div className="card">
          <h2 style={{ marginBottom: 4 }}>คำถามที่พบบ่อย</h2>
          {FAQ.map(([q, a]) => (
            <details key={q} style={{ borderTop: "1px solid var(--line-2)", padding: "10px 0", fontSize: 14 }}>
              <summary style={{ cursor: "pointer", minHeight: 28, fontWeight: 500 }}>{q}</summary>
              <p className="small" style={{ marginTop: 6, color: "var(--ink-2)", lineHeight: 1.6 }}>{a}</p>
            </details>
          ))}
        </div>

        <InstallGuide variant="full" />
      </section>
      <div className="bottom">
        <Link href="/" className="btn big primary">เริ่มใช้เลย</Link>
        <div style={{ marginTop: 12 }}><Footer /></div>
      </div>
    </>
  );
}
