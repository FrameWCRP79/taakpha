import type { Hour } from "./dry";

/**
 * Open-Meteo: free, no API key for non-commercial use, CORS-enabled,
 * so the browser calls it directly — no server of our own.
 */
const FORECAST = "https://api.open-meteo.com/v1/forecast";
const AIR = "https://air-quality-api.open-meteo.com/v1/air-quality";
const GEO = "https://geocoding-api.open-meteo.com/v1/search";

export interface Place {
  name: string;
  lat: number;
  lon: number;
}

export interface Forecast {
  hours: Hour[];
  /** Local "now" at the place, "YYYY-MM-DDTHH:MM" (the place's time zone, not the phone's). */
  now: string;
  timezone: string;
  fetchedAt: number;
  pmAvailable: boolean;
}

interface ForecastJson {
  timezone: string;
  utc_offset_seconds: number;
  hourly: {
    time: string[];
    temperature_2m: number[];
    relative_humidity_2m: number[];
    precipitation_probability: (number | null)[];
    precipitation: number[];
    wind_speed_10m: number[];
    cloud_cover: number[];
    uv_index: (number | null)[];
    vapour_pressure_deficit: number[];
    is_day: number[];
  };
}
interface AirJson {
  hourly?: { time: string[]; pm2_5: (number | null)[] };
}

/** Local wall-clock time at a UTC offset, "YYYY-MM-DDTHH:MM". */
export function localNow(utcOffsetSeconds: number, nowMs = Date.now()): string {
  return new Date(nowMs + utcOffsetSeconds * 1000).toISOString().slice(0, 16);
}

export function toHours(f: ForecastJson, air: AirJson | null): Hour[] {
  const pm = new Map<string, number | null>();
  air?.hourly?.time.forEach((t, i) => pm.set(t, air.hourly!.pm2_5[i]));
  const H = f.hourly;
  return H.time.map((time, i) => ({
    time,
    temp: H.temperature_2m[i],
    rh: H.relative_humidity_2m[i],
    pop: H.precipitation_probability[i] ?? 0,
    precip: H.precipitation[i] ?? 0,
    wind: H.wind_speed_10m[i],
    cloud: H.cloud_cover[i],
    uv: H.uv_index[i] ?? 0,
    vpd: H.vapour_pressure_deficit[i] ?? 0,
    isDay: H.is_day[i] === 1,
    pm25: pm.get(time) ?? null,
  }));
}

export async function fetchForecast(p: Place): Promise<Forecast> {
  const q = `latitude=${p.lat}&longitude=${p.lon}&timezone=auto&forecast_days=7`;
  const vars = "temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,wind_speed_10m,cloud_cover,uv_index,vapour_pressure_deficit,is_day";
  const [fr, ar] = await Promise.all([
    fetch(`${FORECAST}?${q}&hourly=${vars}`),
    // Air quality is a bonus: if it fails, the app still works without the dust warning.
    fetch(`${AIR}?${q}&hourly=pm2_5`).catch(() => null),
  ]);
  if (!fr.ok) throw new Error(`พยากรณ์อากาศโหลดไม่สำเร็จ (${fr.status})`);
  const f = (await fr.json()) as ForecastJson;
  let air: AirJson | null = null;
  if (ar && ar.ok) air = (await ar.json().catch(() => null)) as AirJson | null;
  return {
    hours: toHours(f, air),
    now: localNow(f.utc_offset_seconds),
    timezone: f.timezone,
    fetchedAt: Date.now(),
    pmAvailable: !!air?.hourly?.pm2_5?.some((v) => v !== null),
  };
}

export interface GeoResult extends Place {
  detail: string;
}

/** Search places by name (Thai names work, e.g. "บางนา", "เชียงใหม่"). */
export async function searchPlaces(name: string): Promise<GeoResult[]> {
  const r = await fetch(`${GEO}?name=${encodeURIComponent(name)}&count=6&language=th&format=json`);
  if (!r.ok) throw new Error("ค้นหาสถานที่ไม่สำเร็จ");
  const j = (await r.json()) as { results?: { name: string; latitude: number; longitude: number; admin1?: string; country?: string }[] };
  return (j.results ?? []).map((x) => ({
    name: x.name,
    lat: Math.round(x.latitude * 1000) / 1000,
    lon: Math.round(x.longitude * 1000) / 1000,
    detail: [x.admin1, x.country].filter(Boolean).join(", "),
  }));
}

export function currentPosition(): Promise<Place> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) return reject(new Error("เครื่องนี้ไม่รองรับการหาตำแหน่ง"));
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          name: "ตำแหน่งปัจจุบัน",
          // ~1 km precision is plenty for a forecast, and shares less about where you are.
          lat: Math.round(pos.coords.latitude * 100) / 100,
          lon: Math.round(pos.coords.longitude * 100) / 100,
        }),
      (err) => reject(new Error(err.code === 1 ? "ไม่ได้อนุญาตให้ใช้ตำแหน่ง ลองพิมพ์ชื่อเขตแทน" : "หาตำแหน่งไม่สำเร็จ")),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 30 * 60 * 1000 },
    );
  });
}
