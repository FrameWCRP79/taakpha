"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BackIcon } from "@/components/Art";
import { Footer } from "@/components/Footer";
import { InstallGuide } from "@/components/InstallGuide";
import { ItemPicker, PlacePicker } from "@/components/Pickers";
import { saveSettings, useSettings } from "@/lib/store";

export default function Settings() {
  const s = useSettings();
  const router = useRouter();
  const [changing, setChanging] = useState(false);

  return (
    <>
      <header className="top">
        <Link href="/" className="icon-btn" aria-label="กลับ"><BackIcon /></Link>
        <h1 className="grow">ตั้งค่า</h1>
      </header>

      <section className="pad stack" style={{ marginTop: 6 }}>
        <div className="card stack">
          <h2>ตากผ้าที่ไหน</h2>
          {s.place && !changing ? (
            <div className="between" style={{ alignItems: "center" }}>
              <span>{s.place.name} <span className="small muted">({s.place.lat}, {s.place.lon})</span></span>
              <button type="button" className="btn sm" onClick={() => setChanging(true)}>เปลี่ยน</button>
            </div>
          ) : (
            <PlacePicker onDone={() => { setChanging(false); router.push("/"); }} />
          )}
        </div>

        <div className="card stack">
          <h2>ตากตรงไหน</h2>
          <label className="switch"><span>กลางแจ้ง โดนแดดตรง</span>
            <input type="radio" name="spot" checked={s.spot === "open"} onChange={() => saveSettings({ spot: "open" })} />
          </label>
          <label className="switch"><span>ระเบียงมีหลังคา <span className="small muted">(ฝนปรอยไม่เป็นไร แต่แดดน้อยกว่า)</span></span>
            <input type="radio" name="spot" checked={s.spot === "covered"} onChange={() => saveSettings({ spot: "covered" })} />
          </label>
        </div>

        <div className="card stack">
          <h2>ปกติตากอะไร</h2>
          <ItemPicker />
          <p className="small muted">เลือกหลายอย่างได้ แอปจะหาช่วงตามของที่แห้งช้าที่สุด เวลาที่แสดงเป็นค่าประมาณในวันแดดดี</p>
        </div>

        <div className="card stack" style={{ gap: 6 }}>
          <h2>แอปคิดยังไง</h2>
          <p className="small" style={{ color: "var(--ink-2)", lineHeight: 1.7 }}>
            ทุกชั่วโมงในเวลากลางวันจะได้ “คะแนนตากผ้า” จาก ความแห้งของอากาศ (vapour pressure deficit) แดด/เมฆ และลม
            แล้วลดลงตามโอกาสฝน ถ้าฝนตกจะนับเป็นศูนย์ จากนั้นหาช่วงต่อเนื่องที่สะสมพอให้ของที่เลือกแห้ง
          </p>
          <p className="small muted">
            ฝุ่น PM2.5 เทียบกับค่ามาตรฐานเฉลี่ย 24 ชม. ของไทย 37.5 มคก./ลบ.ม. ทั้งหมดนี้เป็นการประมาณจากพยากรณ์ ไม่ใช่ค่าวัดจริง
          </p>
        </div>

        <InstallGuide variant="full" />
      </section>
      <div className="bottom"><Footer /></div>
    </>
  );
}
