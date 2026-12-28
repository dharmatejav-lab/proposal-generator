import assert from "node:assert/strict";
import { test } from "node:test";
import { isPastDeadline, pastDates } from "../lib/dates.ts";

const today = new Date(2026, 11, 28);

test("past deadlines are caught in common formats", () => {
  for (const s of ["15 March 2010", "March 15, 2010", "2010-03-15", "15/03/2010", "by 2010", "March 2026", "1st Dec 2026"])
    assert.ok(isPastDeadline(s, today), s);
});

test("today, future dates and durations are fine", () => {
  for (const s of ["28 December 2026", "15 January 2027", "December 2026", "within 90 days", "next month", "2027"])
    assert.ok(!isPastDeadline(s, today), s);
});

test("a year on its own in a proposal is not treated as a date", () => {
  assert.deepEqual(pastDates("You have run the clinic since 2010.", today), []);
});
