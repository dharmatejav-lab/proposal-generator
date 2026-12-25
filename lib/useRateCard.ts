"use client";

import { useMemo, useSyncExternalStore } from "react";
import { DEFAULT_CARD, type RateCard } from "./ratecard";
import { RateCardSchema } from "./schema";

export const STORAGE_KEY = "rateCard";

const subscribe = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
};

/** The visitor's saved rate card, or the demo card. */
export function useRateCard(): RateCard {
  const raw = useSyncExternalStore(subscribe, () => localStorage.getItem(STORAGE_KEY), () => null);
  return useMemo(() => {
    if (!raw) return DEFAULT_CARD;
    try {
      return RateCardSchema.parse(JSON.parse(raw));
    } catch {
      return DEFAULT_CARD;
    }
  }, [raw]);
}
