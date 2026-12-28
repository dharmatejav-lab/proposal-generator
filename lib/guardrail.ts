import { pastDates } from "./dates.ts";
import { timeText, type Pkg } from "./ratecard.ts";

export type Flag = {
  level: "red" | "amber";
  message: string;
  match: string;
  line: number;
};

const PRICE =
  /(?:₹|\bRs\.?|\bINR)\s?\d[\d,]*(?:\.\d+)?(?:\s?(?:k|lakhs?|crores?)\b)?(?:\s?(?:–|-|—|to)\s?(?:₹|Rs\.?|INR)?\s?\d[\d,]*(?:\.\d+)?(?:\s?(?:k|lakhs?|crores?)\b)?)?|\b\d[\d,]*(?:\.\d+)?\s?(?:k|lakhs?|rupees|\/-)(?![a-z0-9])/gi;

const NUMBER_WORDS = "one|two|three|four|five|six|seven|eight|nine|ten|a couple of|a few";
const TIME = new RegExp(
  `\\b(\\d+|${NUMBER_WORDS})(?:\\s?(?:–|-|—|to)\\s?(\\d+))?[\\s-]+(?:(?:working|business)\\s+)?(day|week|month)s?\\b`,
  "gi",
);

const RISKY: [RegExp, string][] = [
  [/\bdiscount(?:s|ed)?\b|%\s?off\b/gi, "discount"],
  [/\bfree\b/gi, "free offer"],
  [/\bguarantee(?:s|d)?\b/gi, "guarantee"],
  [/\bclients like\b|\b(?:past|previous|last(?: \d+)?) clients?\b|\btrusted by\b/gi, "past clients"],
  [/\breviews\b|\brated\b/gi, "reviews"],
  [/\bincrease (?:sales|revenue)\b|\b\d+\s?x (?:leads|sales|revenue)\b/gi, "promised result"],
  [/\bby (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|\d)/gi, "promised date"],
];

// "90-day journals" names something the lead sells. It is not a delivery time.
const DESCRIBED = /\b(\d+)-(day|week|month)\s+([a-z]+)/gi;
const SCHEDULE_WORDS = /^(timeline|deadline|delivery|turnaround|launch|build|project|schedule|window|sprint|period|rollout)s?$/i;

function namedThings(enquiry: string): RegExp[] {
  return [...enquiry.matchAll(DESCRIBED)]
    .filter(([, , , noun]) => !SCHEDULE_WORDS.test(noun))
    .map(([, n, unit, noun]) => new RegExp(`\\b${n}-${unit}\\s+${noun.replace(/s$/i, "")}s?\\b`, "gi"));
}

const amounts = (s: string) =>
  [...s.matchAll(/(\d[\d,]*(?:\.\d+)?)\s?(k|lakh|crore)?/gi)].map(([, n, unit]) => {
    const scale = { k: 1e3, lakh: 1e5, crore: 1e7 }[unit?.toLowerCase() ?? ""] ?? 1;
    return Number(n.replace(/,/g, "")) * scale;
  });

/** Claims worth a second look. Also run on the incoming enquiry. */
export function checkClaims(text: string): Flag[] {
  return text.split("\n").flatMap((line, i) =>
    RISKY.flatMap(([re, label]) =>
      [...line.matchAll(re)].map((m): Flag => ({
        level: "amber",
        message: `Check this claim (${label})`,
        match: m[0],
        line: i + 1,
      })),
    ),
  );
}

/** Checks a draft against the chosen packages. Red flags block export. */
export function checkDraft(draft: string, chosen: Pkg[], enquiry = ""): Flag[] {
  const prices = new Set(chosen.flatMap((p) => [p.priceMin, p.priceMax]));
  const flags: Flag[] = [];
  // Your own rate card wording ("90 days of support") is backed up by definition.
  const ownWords = chosen
    .flatMap((p) => p.includes)
    .filter((s) => s.trim())
    .map((s) => new RegExp(s.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"))
    .concat(namedThings(enquiry));
  const allowed = chosen.map((p) => `${timeText(p)}`).join(" or ");

  draft.split("\n").forEach((full, i) => {
    const at = { line: i + 1 };
    const line = ownWords.reduce((s, re) => s.replace(re, " "), full);

    for (const [match] of line.matchAll(PRICE)) {
      if (amounts(match).some((n) => !prices.has(n)))
        flags.push({ level: "red", message: "Price not on your rate card", match, ...at });
    }

    for (const [match, from, to, unit] of line.matchAll(TIME)) {
      const units = `${unit.toLowerCase()}s`;
      const ok = chosen.some(
        (p) =>
          p.timeUnit === units &&
          (to
            ? Number(from) === p.timeMin && Number(to) === p.timeMax
            : Number(from) === p.timeMin || Number(from) === p.timeMax),
      );
      if (!ok)
        flags.push({ level: "red", message: `Timeline not on your rate card${allowed ? ` (card says ${allowed})` : ""}`, match, ...at });
    }

    for (const match of pastDates(line))
      flags.push({ level: "red", message: "Date is in the past", match, ...at });

    for (const [match] of line.matchAll(/\[CONFIRM\]/g))
      flags.push({ level: "amber", message: "Still to confirm", match, ...at });
  });

  return [...flags, ...checkClaims(draft)];
}
