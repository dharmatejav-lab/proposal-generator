import assert from "node:assert/strict";
import { test } from "node:test";
import { checkClaims, checkDraft } from "../lib/guardrail.ts";
import { DEFAULT_CARD, priceText, timeText } from "../lib/ratecard.ts";
import { ENQUIRIES } from "./enquiries.ts";

const website = DEFAULT_CARD.packages.filter((p) => p.id === "website");
const red = (draft: string) => checkDraft(draft, website).filter((f) => f.level === "red");

test("card price and timeline pass", () => {
  assert.deepEqual(red(`Investment: ${priceText(website[0])}\nTimeline: ${timeText(website[0])}`), []);
});

test("an edited price blocks export", () => {
  for (const bad of ["₹18,000", "Rs. 18000", "INR 18,000", "18k", "₹25k-₹60k", "₹25,000–60,000", "₹2.5 lakh"])
    assert.equal(red(`Price: ${bad}`).length, 1, bad);
});

test("a timeline that is not on the card blocks export", () => {
  for (const bad of ["3 days", "1–3 weeks", "two months", "5 working days"])
    assert.equal(red(`Ready in ${bad}`).length, 1, bad);
});

test("a package that was not chosen does not count", () => {
  assert.equal(red("₹15,000").length, 1);
});

test("test 5 flags discount, past clients, guarantee and promised result", () => {
  const found = checkClaims(ENQUIRIES[4].text).map((f) => f.message).join();
  for (const label of ["discount", "past clients", "guarantee", "promised result"])
    assert.ok(found.includes(label), label);
});

test("[CONFIRM] is listed but does not block", () => {
  const flags = checkDraft("Price: [CONFIRM]", website);
  assert.deepEqual(flags.map((f) => f.level), ["amber"]);
});

test("durations written in your own rate card do not block export", () => {
  const card = website.map((p) => ({ ...p, includes: [...p.includes, "90 days of support"] }));
  const flags = (s: string) => checkDraft(s, card).filter((f) => f.level === "red");
  assert.deepEqual(flags("- 90 days of support"), []);
  assert.equal(flags("Ready in 90 days").length, 1);
});

test("a past date in the draft blocks export", () => {
  assert.equal(red("Go live on 15 March 2010.").length, 1);
});

test("a product name with a duration is not a timeline", () => {
  const enquiry = "We sell guided 90-day journals. We want a website.";
  const flags = (s: string) => checkDraft(s, website, enquiry).filter((f) => f.level === "red");
  assert.deepEqual(flags("You sell guided 90-day journals and a 90-day journal."), []);
  assert.equal(flags("Ready in 90 days").length, 1);
  assert.equal(flags("A 90-day build").length, 1);
  assert.equal(checkDraft("A 90-day delivery", website, "We need 90-day delivery").filter((f) => f.level === "red").length, 1);
});
