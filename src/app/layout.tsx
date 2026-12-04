import type { Metadata, Viewport } from "next";
import "@fontsource/ibm-plex-sans-thai/400.css";
import "@fontsource/ibm-plex-sans-thai/500.css";
import "@fontsource/ibm-plex-sans-thai/600.css";
import "@fontsource/ibm-plex-sans-thai/700.css";
import "./globals.css";
import { SkyBackground } from "@/components/Art";
import { RegisterSW } from "@/components/RegisterSW";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";

export const metadata: Metadata = {
  title: "ตากผ้าได้ไหม — ดูช่วงที่ผ้าแห้งเร็วสุด เตือนฝนและฝุ่น",
  description: "ดูพยากรณ์จริงตามตำแหน่ง บอกช่วงเวลาตากผ้าที่แห้งเร็วที่สุด เตือนก่อนฝนมา และเตือนฝุ่น PM2.5 ไม่ต้องสมัคร",
  manifest: `${base}/manifest.webmanifest`,
  icons: { icon: `${base}/icon-192.png`, apple: `${base}/apple-touch-icon.png` },
  appleWebApp: { capable: true, title: "ตากผ้าได้ไหม", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#EEF6FB", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <body>
        <SkyBackground />
        <div className="shell">{children}</div>
        <RegisterSW />
      </body>
    </html>
  );
}
