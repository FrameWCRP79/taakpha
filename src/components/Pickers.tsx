"use client";

import { useState } from "react";
import { ITEMS, type ItemId } from "@/lib/dry";
import { saveSettings, useSettings } from "@/lib/store";
import { currentPosition, searchPlaces, type GeoResult } from "@/lib/weather";

export function ItemPicker({ compact }: { compact?: boolean }) {
  const { items } = useSettings();
  const toggle = (id: ItemId) => {
    const next = items.includes(id) ? items.filter((x) => x !== id) : [...items, id];
    saveSettings({ items: next.length ? next : [id] });
  };
  return (
    <div role="group" aria-label="วันนี้ตากอะไรบ้าง" style={{ display: "grid", gridTemplateColumns: compact ? "repeat(4, minmax(0, 1fr))" : "repeat(2, minmax(0, 1fr))", gap: 6 }}>
      {(Object.keys(ITEMS) as ItemId[]).map((id) => {
        const on = items.includes(id);
        return (
          <button key={id} type="button" aria-pressed={on} onClick={() => toggle(id)}
            style={{
              minHeight: compact ? 44 : 60, padding: compact ? "4px 2px" : "8px 10px", borderRadius: 12, cursor: "pointer",
              border: on ? "2px solid var(--brand)" : "1px solid #C9DCEA", background: on ? "var(--brand-soft)" : "#fff",
              textAlign: compact ? "center" : "left", display: "flex", flexDirection: "column", justifyContent: "center", gap: 2,
            }}>
            <strong style={{ fontSize: compact ? 12 : 14, lineHeight: 1.3 }}>{on ? "✓ " : ""}{ITEMS[id].label}</strong>
            {!compact && <span className="small muted">{ITEMS[id].range}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function PlacePicker({ onDone }: { onDone?: () => void }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<GeoResult[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function useHere() {
    setBusy(true);
    setError(null);
    try {
      saveSettings({ place: await currentPosition() });
      onDone?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : "หาตำแหน่งไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  }
  async function search(e: React.FormEvent) {
    e.preventDefault();
    if (!q.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const r = await searchPlaces(q.trim());
      setResults(r);
      if (!r.length) setError("ไม่เจอชื่อนี้ ลองพิมพ์ชื่ออำเภอหรือจังหวัด หรือพิมพ์เป็นภาษาอังกฤษ เช่น Bang Na");
    } catch (err) {
      setError(err instanceof Error ? err.message : "ค้นหาไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack" style={{ gap: 10 }}>
      <button type="button" className="btn primary" onClick={useHere} disabled={busy}>
        {busy ? "กำลังหา…" : "ใช้ตำแหน่งปัจจุบัน"}
      </button>
      <form className="row" style={{ flexWrap: "nowrap" }} onSubmit={search}>
        <label htmlFor="q" className="sr-only">ค้นหาเขตหรืออำเภอ</label>
        <input id="q" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="หรือพิมพ์เขต / อำเภอ เช่น บางนา" />
        <button type="submit" className="btn" disabled={busy || !q.trim()}>ค้นหา</button>
      </form>
      {error && <p className="note warn">{error}</p>}
      {results && results.length > 0 && (
        <div className="card" style={{ padding: "4px 14px" }}>
          {results.map((r) => (
            <button key={`${r.lat},${r.lon}`} type="button" className="list-row" onClick={() => { saveSettings({ place: { name: r.name, lat: r.lat, lon: r.lon } }); setResults(null); onDone?.(); }}>
              <span className="grow stack" style={{ gap: 0 }}>
                <strong style={{ fontWeight: 600 }}>{r.name}</strong>
                <span className="small muted">{r.detail}</span>
              </span>
            </button>
          ))}
        </div>
      )}
      <span className="small muted">ตำแหน่งใช้ดึงพยากรณ์เท่านั้น เก็บไว้ในเครื่องนี้ (ปัดเป็นระดับประมาณ 1 กม.)</span>
    </div>
  );
}
