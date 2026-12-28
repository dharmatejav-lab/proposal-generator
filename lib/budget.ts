import type { Pkg } from "./ratecard.ts";

/** The largest amount in a budget note: "only 10K" → 10000, "20-30k" → 30000. */
export function budgetAmount(hint: string): number | null {
  const found = [...hint.matchAll(/(\d[\d,]*(?:\.\d+)?)\s?(k|thousand|lakhs?|lacs?|l|crores?)?(?![a-z])/gi)]
    .map(([, n, unit = ""]) => {
      const u = unit.toLowerCase();
      const scale = u === "k" || u === "thousand" ? 1e3 : u.startsWith("l") ? 1e5 : u.startsWith("c") ? 1e7 : 1;
      return Number(n.replace(/,/g, "")) * scale;
    })
    .filter((n) => n >= 1000);
  return found.length ? Math.max(...found) : null;
}

/** Set when their budget is below the lowest you could charge for what they need. */
export function budgetShortfall(hint: string | null, chosen: Pkg[]) {
  const budget = hint ? budgetAmount(hint) : null;
  const from = chosen.reduce((sum, p) => sum + p.priceMin, 0);
  return budget !== null && budget < from ? { budget, from } : null;
}
