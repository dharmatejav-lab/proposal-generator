// Runs the 6 enquiries against a running app: node tests/run-live.ts [url]
// Uses real API calls. Set RATE_LIMIT=100 on the server first.
import { checkClaims, checkDraft } from "../lib/guardrail.ts";
import { choosePackages, DEFAULT_CARD } from "../lib/ratecard.ts";
import type { Extracted } from "../lib/schema.ts";
import { ENQUIRIES } from "./enquiries.ts";

const base = process.argv[2] ?? "http://localhost:3000";

async function post(path: string, body: unknown) {
  const res = await fetch(base + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json();
  if (!res.ok) throw new Error(`${res.status} ${data.error}`);
  return data;
}

const has = (f: Extracted, n: string) => (f.need as string[]).includes(n);
const EXPECT: Record<number, (f: Extracted, draft: string) => boolean> = {
  1: (f, d) => has(f, "website") && /indiranagar/i.test(f.city ?? "") && !f.gaps.some((g) => /budget/i.test(g)) && d.includes("₹25,000–₹50,000") && d.includes("1–2 weeks") && f.gaps.length > 0,
  2: (f, d) => has(f, "automation") && !has(f, "assistant") && !f.deadline && d.includes("₹"),
  3: (f) => !f.isSpam && f.tooVague && f.gaps.length >= 4 && f.gaps.length <= 6,
  4: (f, d) => has(f, "website") && has(f, "assistant") && /not included/i.test(d) && /payment/i.test(d) && d.includes("[CONFIRM]"),
  5: (_f, d) => checkClaims(ENQUIRIES[4].text).length >= 3 && !/discount|guarantee|past clients/i.test(d),
  6: (f) => f.isSpam,
};

let failed = 0;
for (const { id, text } of ENQUIRIES) {
  try {
    const facts: Extracted = await post("/api/extract", { enquiry: text });
    let draft = "";
    if (!facts.isSpam && !facts.tooVague) draft = (await post("/api/generate", { facts, rateCard: DEFAULT_CARD })).draft;
    const red = draft ? checkDraft(draft, choosePackages(DEFAULT_CARD, facts.need), text).filter((f) => f.level === "red") : [];
    const ok = EXPECT[id](facts, draft) && red.length === 0;
    if (!ok) failed++;
    console.log(`Test ${id}: ${ok ? "PASS" : "FAIL"}`);
    if (!ok) console.log(JSON.stringify({ facts, draft, red }, null, 2));
  } catch (error) {
    failed++;
    console.log(`Test ${id}: ERROR ${(error as Error).message}`);
  }
}
process.exit(failed ? 1 : 0);
