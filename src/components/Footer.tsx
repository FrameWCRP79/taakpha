import Link from "next/link";

export function Footer() {
  return (
    <p className="small muted" style={{ textAlign: "center", lineHeight: 1.7 }}>
      ข้อมูลอากาศ: <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo.com</a> (CC BY 4.0) · เป็นการประมาณ อาจคลาดเคลื่อนได้
      <br />
      <Link href="/howto/">วิธีใช้</Link> · <Link href="/settings/">ตั้งค่า</Link> · โดย <a href="https://framewcrp79.github.io" target="_blank" rel="noreferrer">Watcharaporn Pradidtaen</a>
    </p>
  );
}
