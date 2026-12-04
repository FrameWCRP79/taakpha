"use client";

import { useSyncExternalStore } from "react";
import type { ItemId, Spot } from "./dry";
import type { Place } from "./weather";

/** Settings only, in this browser. No account, no server. */
export interface Settings {
  place: Place | null;
  items: ItemId[];
  spot: Spot;
  /** "I've hung it out": when, local time at the place, and what. */
  hungAt: string | null;
  hungItems: ItemId[];
}

const KEY = "taakpha-v1";
const DEFAULTS: Settings = { place: null, items: ["clothes"], spot: "open", hungAt: null, hungItems: [] };

let cache: Settings | null = null;
const listeners = new Set<() => void>();

function load(): Settings {
  if (cache) return cache;
  try {
    const raw = typeof window !== "undefined" ? localStorage.getItem(KEY) : null;
    cache = raw ? { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Settings>) } : DEFAULTS;
  } catch {
    cache = DEFAULTS;
  }
  return cache;
}

export function saveSettings(patch: Partial<Settings>) {
  cache = { ...load(), ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    /* private mode: keep in memory */
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export const useSettings = () => useSyncExternalStore(subscribe, load, () => DEFAULTS);
