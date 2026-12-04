"use client";

import { useEffect, useState } from "react";

/** Chrome/Edge/Samsung on Android fire this when the app can be installed with one tap. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type Platform = "ios" | "android" | "other";
type InApp = "line" | "facebook" | "instagram" | null;

const DISMISS_KEY = "taakpha-install-dismissed";

function detect(): { platform: Platform; inApp: InApp; standalone: boolean } {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua);
  const inApp: InApp = / Line\//i.test(ua) ? "line" : /FBAN|FBAV/.test(ua) ? "facebook" : /Instagram/.test(ua) ? "instagram" : null;
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return { platform: ios ? "ios" : android ? "android" : "other", inApp, standalone };
}

// Keep the Android install event even if it fires before this component mounts.
let savedPrompt: BeforeInstallPromptEvent | null = null;
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    savedPrompt = e as BeforeInstallPromptEvent;
  });
}

const ShareIcon = () => (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0F7B63" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: "-3px" }}>
    <path d="M12 3v12" /><path d="M8 7l4-4 4 4" /><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
  </svg>
);

const IN_APP_NAME: Record<NonNullable<InApp>, string> = { line: "LINE", facebook: "Facebook", instagram: "Instagram" };

/**
 * How to put the app on the home screen, tailored to the phone.
 * variant "card": dismissible card for the home screen (hidden once installed or dismissed).
 * variant "full": always shows both platforms (how-to and settings pages).
 */
export function InstallGuide({ variant }: { variant: "card" | "full" }) {
  const [info, setInfo] = useState<ReturnType<typeof detect> | null>(null);
  const [canPrompt, setCanPrompt] = useState(false);
  const [dismissed, setDismissed] = useState(true);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    setInfo(detect());
    setCanPrompt(!!savedPrompt);
    try { setDismissed(localStorage.getItem(DISMISS_KEY) === "1"); } catch { setDismissed(false); }
    const onPrompt = (e: Event) => { e.preventDefault(); savedPrompt = e as BeforeInstallPromptEvent; setCanPrompt(true); };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!info) return null;
  if (variant === "card" && (info.standalone || installed || dismissed)) return null;

  async function install() {
    if (!savedPrompt) return;
    await savedPrompt.prompt();
    const { outcome } = await savedPrompt.userChoice;
    savedPrompt = null;
    setCanPrompt(false);
    if (outcome === "accepted") setInstalled(true);
  }
  function dismiss() {
    setDismissed(true);
    try { localStorage.setItem(DISMISS_KEY, "1"); } catch { /* ignore */ }
  }

  const ios = (
    <ol className="small" style={{ margin: 0, paddingLeft: 20, lineHeight: 1.8 }}>
      <li>เปิดลิงก์นี้ใน <strong>Safari</strong> (หรือ Chrome)</li>
      <li>กดปุ่ม <strong>แชร์</strong> <ShareIcon /> แถบล่างของจอ (บางรุ่นอยู่ในเมนู ⋯)</li>
      <li>เลื่อนลงแล้วเลือก <strong>“เพิ่มไปยังหน้าจอโฮม”</strong></li>
      <li>กด <strong>เพิ่ม</strong> จะได้ไอคอนบนหน้าจอ</li>
    </ol>
  );
  const android = (
    <ol className="small" style={{ margin: 0, paddingLeft: 20, lineHeight: 1.8 }}>
      <li>เปิดลิงก์นี้ใน <strong>Chrome</strong></li>
      <li>กดเมนู <strong>⋮</strong> มุมขวาบน</li>
      <li>เลือก <strong>“ติดตั้งแอป”</strong> หรือ <strong>“เพิ่มลงในหน้าจอหลัก”</strong></li>
      <li>กด <strong>ติดตั้ง</strong> จะได้ไอคอนบนหน้าจอ</li>
    </ol>
  );

  const body = info.standalone || installed ? (
    <p className="note">✓ ติดตั้งในเครื่องนี้แล้ว เปิดจากไอคอนบนหน้าจอได้เลย</p>
  ) : info.inApp ? (
    <p className="note warn">
      ตอนนี้เปิดอยู่ใน {IN_APP_NAME[info.inApp]} ซึ่งติดตั้งแอปและหาตำแหน่งไม่ได้ กดเมนู ⋯ แล้วเลือก
      “เปิดในเบราว์เซอร์” ({info.platform === "ios" ? "Safari" : "Chrome"}) ก่อน แล้วทำตามขั้นตอนด้านล่าง
    </p>
  ) : canPrompt ? (
    <button type="button" className="btn primary" onClick={install}>ติดตั้งแอปเลย</button>
  ) : null;

  const steps =
    variant === "full" || info.platform === "other" ? (
      <>
        <strong className="small">iPhone / iPad</strong>
        {ios}
        <strong className="small">Android</strong>
        {android}
      </>
    ) : info.platform === "ios" ? ios : canPrompt ? null : android;

  return (
    <section className="card stack" style={{ gap: 8 }} aria-label="วิธีติดตั้งลงมือถือ">
      <div className="between" style={{ alignItems: "center" }}>
        <h2>📲 ติดตั้งลงมือถือ</h2>
        {variant === "card" && <button type="button" className="link" onClick={dismiss}>ไว้ทีหลัง</button>}
      </div>
      <p className="small muted">มีไอคอนบนหน้าจอเหมือนแอปทั่วไป เปิดเต็มจอ ใช้ได้แม้ไม่มีเน็ต ไม่ต้องโหลดจาก App Store</p>
      {body}
      {!(info.standalone || installed) && steps}
    </section>
  );
}
