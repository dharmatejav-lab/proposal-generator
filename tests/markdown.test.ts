import assert from "node:assert/strict";
import { test } from "node:test";
import { parseBlocks, toPlainText } from "../lib/markdown.ts";

const draft = "# Proposal\n\n## Investment\n**Website:** ₹25,000–₹50,000\n\n- Home\n- Contact\n\n1. Hours?\n\n---\nDraft for review. Not sent.";

test("plain text has no Markdown symbols and no review footer", () => {
  assert.equal(toPlainText(draft), "Proposal\n\nInvestment\n\nWebsite: ₹25,000–₹50,000\n\n• Home\n• Contact\n\n1. Hours?");
});

test("headings and lists are recognised", () => {
  assert.deepEqual(parseBlocks(draft).map((b) => b.type), ["heading", "heading", "para", "list", "list"]);
});
