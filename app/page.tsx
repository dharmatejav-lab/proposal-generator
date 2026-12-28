"use client";

import { useState } from "react";
import { Nav } from "@/app/components/Nav";
import { PrintDoc } from "@/app/components/PrintDoc";
import { QuestionsCard } from "@/app/components/QuestionsCard";
import { budgetShortfall } from "@/lib/budget";
import { isPastDeadline } from "@/lib/dates";
import { checkClaims, checkDraft, type Flag } from "@/lib/guardrail";
import { toPlainText } from "@/lib/markdown";
import { choosePackages, formatINR, priceText, RATE_CARD_LABEL, timeText } from "@/lib/ratecard";
import { MAX_CHARS, NEEDS, type Extracted } from "@/lib/schema";
import { useRateCard } from "@/lib/useRateCard";

const NEED_LABELS = { website: "Website", assistant: "AI assistant", automation: "Automation", other: "Something else" };
const TEXT_FIELDS = [
  ["businessName", "Business name"],
  ["businessType", "Business type"],
  ["city", "City"],
  ["currentSituation", "Current situation"],
  ["budgetHint", "Budget hint"],
  ["deadline", "Deadline"],
] as const;
const LIST_FIELDS = [
  ["mustHaves", "Must-haves (one per line)"],
  ["gaps", "Questions to ask (one per line)"],
] as const;

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Something went wrong. Try again.");
  return data as T;
}

const lines = (list: string[]) => list.map((s) => s.trim()).filter(Boolean);

/** The flagged line, with the problem marked. */
function Excerpt({ line, match }: { line: string; match: string }) {
  const i = line.indexOf(match);
  if (i < 0) return <strong>{match}</strong>;
  const from = Math.max(0, i - 40);
  const to = Math.min(line.length, i + match.length + 40);
  return (
    <span className="mt-1 block rounded-lg bg-card p-2 text-ink">
      {from > 0 && "…"}
      {line.slice(from, i)}
      <mark className="rounded bg-red-bg px-1 font-semibold text-red underline">{match}</mark>
      {line.slice(i + match.length, to)}
      {to < line.length && "…"}
    </span>
  );
}

function FlagBox({ flags, title, text, onShow }: { flags: Flag[]; title: string; text: string; onShow?: (f: Flag) => void }) {
  if (!flags.length) return null;
  const red = flags.some((f) => f.level === "red");
  const lineList = text.split("\n");
  return (
    <div role="status" className={`box ${red ? "box-red" : "box-amber"}`}>
      <p className="font-semibold">{title}</p>
      <ul className="mt-2 space-y-3 break-words">
        {flags.map((f, i) => (
          <li key={i}>
            {f.level === "red" ? "⛔" : "⚠️"} {f.message}
            <Excerpt line={lineList[f.line - 1] ?? ""} match={f.match} />
            {onShow && (
              <button onClick={() => onShow(f)} className="mt-1 min-h-9 font-medium underline underline-offset-4">
                Show in draft (line {f.line})
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

// Selects the flagged words in the editor and scrolls them into view.
function showInDraft(flag: Flag) {
  const el = document.getElementById("draft") as HTMLTextAreaElement | null;
  if (!el) return;
  const full = el.value;
  const all = full.split("\n");
  const lineStart = all.slice(0, flag.line - 1).reduce((n, l) => n + l.length + 1, 0);
  const start = lineStart + Math.max(0, all[flag.line - 1]?.indexOf(flag.match) ?? 0);
  // Measure how far down the match is, counting wrapped lines.
  el.value = full.slice(0, start);
  const top = el.scrollHeight;
  el.value = full;
  el.focus({ preventScroll: true });
  el.setSelectionRange(start, start + flag.match.length);
  el.scrollTop = top > el.clientHeight ? top - el.clientHeight / 2 : 0;
  el.scrollIntoView({ block: "center", behavior: "smooth" });
}

export default function Home() {
  const card = useRateCard();
  const [enquiry, setEnquiry] = useState("");
  const [facts, setFacts] = useState<Extracted | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState<"" | "read" | "write">("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [tab, setTab] = useState<"questions" | "proposal">("proposal");
  const [readCount, setReadCount] = useState(0);

  const chosen = facts ? choosePackages(card, facts.need) : [];
  const flags = draft ? checkDraft(draft, chosen, enquiry) : [];
  const blocked = flags.some((f) => f.level === "red");
  const gaps = lines(facts?.gaps ?? []);
  const vague = !!facts?.tooVague;
  const view = vague ? "questions" : tab;
  const shortfall = budgetShortfall(facts?.budgetHint ?? null, chosen);
  const budgetWarning = shortfall && (
    <p role="status" className="box box-amber">
      ⚠️ Their budget ({formatINR(shortfall.budget)}) is below your starting price ({formatINR(shortfall.from)}). Talk about this before you send a proposal.
    </p>
  );
  const pastDeadline = !!facts?.deadline && isPastDeadline(facts.deadline);

  async function run(kind: "read" | "write", work: () => Promise<void>) {
    setBusy(kind);
    setError("");
    try {
      await work();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy("");
    }
  }

  const read = (text = enquiry) =>
    run("read", async () => {
      setFacts(null);
      setDraft("");
      setTab("proposal");
      setFacts(await post<Extracted>("/api/extract", { enquiry: text }));
      setReadCount((n) => n + 1);
    });

  function addReply(reply: string) {
    const combined = `${enquiry.trim()}\n\nTheir answer: ${reply}`;
    if (combined.length > MAX_CHARS)
      return setError(`The enquiry and answer together are over ${MAX_CHARS} characters. Shorten one of them.`);
    setEnquiry(combined);
    read(combined);
  }

  const write = () =>
    run("write", async () => {
      if (!facts) return;
      const reviewed = { ...facts, mustHaves: lines(facts.mustHaves), gaps: lines(facts.gaps) };
      const res = await post<{ draft: string }>("/api/generate", { facts: reviewed, rateCard: card });
      setDraft(res.draft);
      setTab("proposal");
      setCopied(false);
    });

  const update = (patch: Partial<Extracted>) => {
    setFacts((f) => (f ? { ...f, ...patch } : f));
  };

  // The browser's print dialog saves the PDF; the title becomes the file name.
  function downloadPdf() {
    const slug = (facts?.businessName ?? facts?.businessType ?? "draft").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const title = document.title;
    document.title = `proposal-${slug || "draft"}-${new Date().toLocaleDateString("en-CA")}`;
    window.addEventListener("afterprint", () => { document.title = title; }, { once: true });
    window.print();
  }

  const showFacts = facts && !facts.isSpam && !facts.tooVague;

  return (
    <>
    <main className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6">
      <Nav href="/setup" label="Rate card" help />

      <header className="space-y-3 py-6">
        <h1 className="font-serif text-4xl leading-tight sm:text-5xl">
          It quotes <em className="text-accent">only from your own</em> rate card.
        </h1>
        <p className="text-muted">Type or paste an enquiry, check the facts, send a proposal. It flags anything it can&apos;t back up.</p>
        <p className="box box-amber inline-block">Don&apos;t paste private client details.</p>
      </header>

      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <div className="min-w-0 space-y-5">
          <section className="card">
            <p className="label">01 · Enquiry</p>
            <label htmlFor="enquiry" className="title block">Type or paste the enquiry</label>
            <textarea id="enquiry" rows={6} maxLength={MAX_CHARS} value={enquiry} onChange={(e) => setEnquiry(e.target.value)} className="field" />
            <div className="flex items-center justify-between gap-3">
              <p className="font-mono text-xs text-muted">{enquiry.length}/{MAX_CHARS}</p>
              <button onClick={() => read()} disabled={!enquiry.trim() || !!busy} className="btn">
                {busy === "read" ? "Reading…" : "Read enquiry →"}
              </button>
            </div>
          </section>

          {error && <p role="alert" className="box box-red">{error}</p>}

          {facts && <FlagBox flags={checkClaims(enquiry)} title="The enquiry asks for things to be careful about" text={enquiry} />}

          {!showFacts && !facts?.isSpam && (
            <section className="card">
              <p className="label">02 · Facts and rate card</p>
              <p className="box border-dashed text-center text-muted">
                {vague ? "Add their answer first. The facts to check appear here." : "Read an enquiry. The facts to check appear here."}
              </p>
            </section>
          )}

          {showFacts && (
            <section className="card">
              <p className="label">02 · Facts and rate card</p>
              <h2 className="title">Check the facts</h2>
              <fieldset>
                <legend className="text-sm font-medium">What they need</legend>
                <div className="flex flex-wrap gap-x-4">
                  {NEEDS.map((n) => (
                    <label key={n} className="flex min-h-11 items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        className="size-4 accent-accent"
                        checked={facts.need.includes(n)}
                        onChange={(e) => update({ need: e.target.checked ? [...facts.need, n] : facts.need.filter((x) => x !== n) })}
                      />
                      {NEED_LABELS[n]}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="grid gap-3 sm:grid-cols-2">
                {TEXT_FIELDS.map(([key, label]) => (
                  <label key={key} className="block text-sm font-medium">
                    {label} {!facts[key] && <span className="tag">[CONFIRM]</span>}
                    <input value={facts[key] ?? ""} onChange={(e) => update({ [key]: e.target.value || null })} aria-invalid={key === "deadline" && pastDeadline} className={`field ${facts[key] ? "" : "field-empty"}`} />
                    {key === "deadline" && pastDeadline && <span role="alert" className="mt-1 block text-red">That date has passed. Change or clear it.</span>}
                  </label>
                ))}
              </div>
              {LIST_FIELDS.map(([key, label]) => (
                <label key={key} className="block text-sm font-medium">
                  {label} {!facts[key].length && <span className="tag">[CONFIRM]</span>}
                  <textarea rows={4} value={facts[key].join("\n")} onChange={(e) => update({ [key]: e.target.value ? e.target.value.split("\n") : [] })} className={`field ${facts[key].length ? "" : "field-empty"}`} />
                </label>
              ))}
              <div className="box space-y-1">
                <p className="label">Rate card summary</p>
                {chosen.length ? (
                  chosen.map((p) => (
                    <p key={p.id} className="flex flex-wrap justify-between gap-x-3">
                      <span className="font-medium">{p.name}</span>
                      <span>{priceText(p)} · {timeText(p)}</span>
                    </p>
                  ))
                ) : (
                  <p>No package matches. Price and timeline will show as [CONFIRM].</p>
                )}
                <p className="text-muted">{RATE_CARD_LABEL}</p>
              </div>
              {budgetWarning}
              <button onClick={write} disabled={!!busy || pastDeadline} className="btn w-full">
                {busy === "write" ? "Writing…" : "Write proposal →"}
              </button>
            </section>
          )}
        </div>

        <div className="min-w-0 space-y-5 lg:sticky lg:top-5">
          {facts?.isSpam && <p className="box box-red">Looks like spam. No proposal written.</p>}

          {!facts?.isSpam && (
            <section className="card">
              <p className="label">03 · {view === "questions" ? "Ask before quoting" : "Proposal and guardrail"}</p>
              {facts && (
                <div className="flex flex-wrap gap-2" role="group" aria-label="What to send">
                  <button aria-pressed={view === "questions"} onClick={() => setTab("questions")} className={view === "questions" ? "btn" : "btn-quiet"}>
                    Reply with questions
                  </button>
                  <button aria-pressed={view === "proposal"} disabled={vague} onClick={() => setTab("proposal")} className={view === "proposal" ? "btn" : "btn-quiet disabled:cursor-not-allowed disabled:opacity-40"}>
                    Proposal
                  </button>
                </div>
              )}

              {facts && (
                <div hidden={view !== "questions"} className="space-y-3">
                  <h2 className="title">{vague ? "Not enough to quote yet" : "Ask what you still need"}</h2>
                  <QuestionsCard key={readCount} gaps={gaps} businessName={facts.businessName} sender={card.business} enquiry={enquiry} onReply={addReply} busy={busy === "read"} />
                </div>
              )}

              {view === "proposal" && (
                <>
                  <label htmlFor="draft" className="title block">{draft ? "Edit and send" : "Your proposal draft"}</label>
                  {draft ? (
                    <>
                      <textarea id="draft" value={draft} onChange={(e) => { setDraft(e.target.value); setCopied(false); }} className="field h-[50vh] min-h-72 font-mono text-sm" />
                      <FlagBox flags={flags} title={blocked ? "Export blocked. Fix the red items first." : "Check before sending"} text={draft} onShow={showInDraft} />
                      {budgetWarning}
                      {!flags.length && <p className="box box-green">All prices and timelines match your rate card.</p>}
                      <div className="flex flex-wrap justify-end gap-3">
                        <button disabled={blocked} onClick={async () => { await navigator.clipboard.writeText(toPlainText(draft)); setCopied(true); }} className="btn-quiet disabled:cursor-not-allowed disabled:opacity-40">
                          {copied ? "Copied" : "Copy text"}
                        </button>
                        <button disabled={blocked} onClick={downloadPdf} className="btn">Download PDF</button>
                      </div>
                      <p className="text-xs text-muted">Choose “Save as PDF” in the window that opens.</p>
                    </>
                  ) : (
                    <p className="box border-dashed py-10 text-center text-muted">
                      {busy === "write" ? "Writing your draft…" : "Read an enquiry, check the facts, then write. The draft appears here."}
                    </p>
                  )}
                </>
              )}
            </section>
          )}
        </div>
      </div>
    </main>
      {draft && !blocked && <PrintDoc draft={draft} business={card.business} site={card.site} />}
    </>
  );
}
