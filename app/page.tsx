"use client";

import Link from "next/link";
import { useState } from "react";
import { ThemeToggle } from "@/app/components/ThemeToggle";
import { checkClaims, checkDraft, type Flag } from "@/lib/guardrail";
import { choosePackages, priceText, RATE_CARD_LABEL, timeText } from "@/lib/ratecard";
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

function FlagBox({ flags, title }: { flags: Flag[]; title: string }) {
  if (!flags.length) return null;
  const red = flags.some((f) => f.level === "red");
  return (
    <div role="status" className={`box ${red ? "box-red" : "box-amber"}`}>
      <p className="font-semibold">{title}</p>
      <ul className="mt-1 space-y-1 break-words">
        {flags.map((f, i) => (
          <li key={i}>
            {f.level === "red" ? "⛔" : "⚠️"} Line {f.line}: {f.message}: <strong>{f.match}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Home() {
  const card = useRateCard();
  const [enquiry, setEnquiry] = useState("");
  const [facts, setFacts] = useState<Extracted | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState<"" | "read" | "write">("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const chosen = facts ? choosePackages(card, facts.need) : [];
  const flags = draft ? checkDraft(draft, chosen) : [];
  const blocked = flags.some((f) => f.level === "red");
  const holding = `Thanks for getting in touch. To suggest the right thing, could you tell me:\n${(facts?.gaps ?? []).map((g) => `- ${g}`).join("\n")}`;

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

  const read = () =>
    run("read", async () => {
      setFacts(null);
      setDraft("");
      setFacts(await post<Extracted>("/api/extract", { enquiry }));
    });

  const write = () =>
    run("write", async () => {
      if (!facts) return;
      const reviewed = { ...facts, mustHaves: lines(facts.mustHaves), gaps: lines(facts.gaps) };
      const res = await post<{ draft: string }>("/api/generate", { facts: reviewed, rateCard: card });
      setDraft(res.draft);
      setCopied(false);
    });

  const update = (patch: Partial<Extracted>) => {
    setFacts((f) => (f ? { ...f, ...patch } : f));
  };

  function download() {
    const slug = (facts?.businessType ?? "draft").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const url = URL.createObjectURL(new Blob([draft], { type: "text/markdown" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `proposal-${slug || "draft"}-${new Date().toLocaleDateString("en-CA")}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const showFacts = facts && !facts.isSpam && !facts.tooVague;

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6">
      <nav className="flex items-center justify-between gap-3 border-b border-line pb-4">
        <div>
          <p className="font-serif text-xl">{card.business}</p>
          <p className="label">Proposal Generator</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/setup" className="btn-quiet flex items-center">Rate card</Link>
          <ThemeToggle />
        </div>
      </nav>

      <header className="space-y-3 py-6">
        <h1 className="font-serif text-4xl leading-tight sm:text-5xl">
          It quotes <em className="text-accent">only from your own</em> rate card.
        </h1>
        <p className="text-muted">Paste an enquiry, check the facts, export a draft. It flags anything it can&apos;t back up.</p>
        <p className="box box-amber inline-block">Demo. Don&apos;t paste private client details.</p>
      </header>

      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <div className="min-w-0 space-y-5">
          <section className="card">
            <p className="label">01 · Enquiry</p>
            <label htmlFor="enquiry" className="title block">Paste the enquiry</label>
            <textarea id="enquiry" rows={6} maxLength={MAX_CHARS} value={enquiry} onChange={(e) => setEnquiry(e.target.value)} className="field" />
            <div className="flex items-center justify-between gap-3">
              <p className="font-mono text-xs text-muted">{enquiry.length}/{MAX_CHARS}</p>
              <button onClick={read} disabled={!enquiry.trim() || !!busy} className="btn">
                {busy === "read" ? "Reading…" : "Read enquiry →"}
              </button>
            </div>
          </section>

          {error && <p role="alert" className="box box-red">{error}</p>}

          {facts && <FlagBox flags={checkClaims(enquiry)} title="The enquiry asks for things to be careful about" />}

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
                    <input value={facts[key] ?? ""} onChange={(e) => update({ [key]: e.target.value || null })} className={`field ${facts[key] ? "" : "field-empty"}`} />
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
              <button onClick={write} disabled={!!busy} className="btn w-full">
                {busy === "write" ? "Writing…" : "Write proposal →"}
              </button>
            </section>
          )}
        </div>

        <div className="min-w-0 space-y-5 lg:sticky lg:top-5">
          {facts?.isSpam && <p className="box box-red">Looks like spam. No proposal written.</p>}

          {facts && !facts.isSpam && facts.tooVague && (
            <section className="card">
              <p className="label">03 · Holding reply</p>
              <h2 className="title">Not enough to quote yet</h2>
              <pre className="box whitespace-pre-wrap font-sans">{holding}</pre>
              <button onClick={() => navigator.clipboard.writeText(holding)} className="btn">Copy reply</button>
            </section>
          )}

          {!facts?.isSpam && !facts?.tooVague && (
            <section className="card">
              <p className="label">03 · Proposal and guardrail</p>
              <label htmlFor="draft" className="title block">{draft ? "Edit and export" : "Your proposal draft"}</label>
              {draft ? (
                <>
                  <textarea id="draft" value={draft} onChange={(e) => { setDraft(e.target.value); setCopied(false); }} className="field h-[50vh] min-h-72 font-mono text-sm" />
                  <FlagBox flags={flags} title={blocked ? "Export blocked. Fix the red lines first." : "Check before sending"} />
                  {!flags.length && <p className="box box-green">All prices and timelines match your rate card.</p>}
                  <div className="flex justify-end gap-3">
                    <button disabled={blocked} onClick={async () => { await navigator.clipboard.writeText(draft); setCopied(true); }} className="btn-quiet disabled:cursor-not-allowed disabled:opacity-40">
                      {copied ? "Copied" : "Copy text"}
                    </button>
                    <button disabled={blocked} onClick={download} className="btn">Download .md</button>
                  </div>
                </>
              ) : (
                <p className="box border-dashed py-10 text-center text-muted">
                  {busy === "write" ? "Writing your draft…" : "Read an enquiry, check the facts, then write. The draft appears here."}
                </p>
              )}
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
