"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchForecast, localNow, type Forecast, type Place } from "./weather";

const CACHE_KEY = "taakpha-forecast";
const FRESH_MS = 30 * 60 * 1000; // re-fetch at most every 30 minutes

interface Cached { key: string; data: Forecast; offset: number }

const placeKey = (p: Place) => `${p.lat},${p.lon}`;

/** Forecast for a place, cached so the app opens instantly (and offline) with the last data. */
export function useForecast(place: Place | null) {
  const [data, setData] = useState<Forecast | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (force = false) => {
    if (!place) return;
    let cached: Cached | null = null;
    try {
      cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
    } catch { /* ignore */ }
    if (cached && cached.key === placeKey(place)) {
      // refresh "now" so a cached forecast still points at the current hour
      setData({ ...cached.data, now: localNow(cached.offset) });
      if (!force && Date.now() - cached.data.fetchedAt < FRESH_MS) return;
    }
    setLoading(true);
    try {
      const f = await fetchForecast(place);
      const offsetSec = Math.round((Date.parse(f.now + ":00Z") - Date.now()) / 1000 / 60) * 60;
      setData(f);
      setError(null);
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify({ key: placeKey(place), data: f, offset: offsetSec } satisfies Cached));
      } catch { /* ignore */ }
    } catch (e) {
      setError(e instanceof Error ? e.message : "โหลดพยากรณ์ไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  }, [place]);

  useEffect(() => {
    void load();
    const onVisible = () => document.visibilityState === "visible" && void load();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [load]);

  return { data, error, loading, refresh: () => load(true) };
}
