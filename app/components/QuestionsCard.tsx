"use client";

import { useState } from "react";
import { checkDraft } from "@/lib/guardrail";

/** A short message asking the lead what's still unknown. Built from the gaps, no AI call. */
export function QuestionsCard({
  gaps,
  businessName,
  sender,
  enquiry,
  onReply,
  busy,
}: {
  gaps: string[];
  businessName: string | null;
  sender: string;
  enquiry: string;
  onReply: (reply: string) => void;
  busy: boolean;
}) {
  const [picked, setPicked] = useState(() => gaps.map((_, i) => i < 4));
  const [edited, setEdited] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [copied, setCopied] = useState(false);

  const questions = gaps.filter((_, i) => picked[i]);
  const built = [
    `Hi, thanks for getting in touch${businessName ? ` about ${businessName}` : ""}. Before I send a proposal, could you tell me:`,
    questions.map((q, i) => `${i + 1}. ${q}`).join("\n"),
    `Thanks,\n${sender}`,
  ].join("\n\n");
  const message = edited ?? built;
  // No prices or timelines belong in a questions message.
  // Quoting a past date back is fine here: that is how you ask them to correct it.
  const problems = checkDraft(message, [], enquiry).filter((f) => f.level === "red" && f.message !== "Date is in the past");
  const blocked = problems.length > 0 || (edited === null && !questions.length);

  return (
    <>
      <fieldset className="space-y-1">
        <legend className="text-sm font-medium">Questions to include</legend>
        {gaps.map((q, i) => (
          <label key={i} className="flex min-h-11 items-center gap-3 text-sm">
            <input
              type="checkbox"
              className="size-4 shrink-0 accent-accent"
              checked={picked[i] ?? false}
              onChange={(e) => {
                setPicked(gaps.map((_, j) => (j === i ? e.target.checked : (picked[j] ?? false))));
                setEdited(null);
                setCopied(false);
              }}
            />
            {q}
          </label>
        ))}
      </fieldset>

      <label className="block text-sm font-medium">
        Message
        <textarea rows={10} value={message} onChange={(e) => { setEdited(e.target.value); setCopied(false); }} className="field" />
      </label>

      {problems.map((f, i) => (
        <p key={i} className="box box-red">Take out <strong>{f.match}</strong>. A questions message carries no prices or timelines.</p>
      ))}

      <div className="flex flex-wrap justify-end gap-3">
        <button disabled={blocked} onClick={async () => { await navigator.clipboard.writeText(message); setCopied(true); }} className="btn-quiet disabled:cursor-not-allowed disabled:opacity-40">
          {copied ? "Copied" : "Copy"}
        </button>
        <button disabled={blocked} onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank", "noopener")} className="btn">
          Open in WhatsApp
        </button>
      </div>
      <p className="text-xs text-muted">Nothing sends by itself. You choose the chat and press send.</p>

      <div className="space-y-2 border-t border-line pt-3">
        <label className="block text-sm font-medium">
          Their answer
          <textarea rows={4} value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Paste their reply here" className="field" />
        </label>
        <button disabled={!reply.trim() || busy} onClick={() => onReply(reply.trim())} className="btn">
          {busy ? "Reading…" : "Add to enquiry and read again"}
        </button>
      </div>
    </>
  );
}
