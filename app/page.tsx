"use client";

import Link from "next/link";
import { useState } from "react";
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
      <ul className="mt-1 space-y-1">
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

  return (
    <main className="mx-auto w-full max-w-2xl space-y-6 px-4 py-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold">Proposal Generator</h1>
        <p>It quotes only from your own rate card, and flags anything it can&apos;t back up.</p>
        <p className="box box-amber text-sm">Demo. Don&apos;t paste private client details.</p>
        <p className="text-sm">
          Quoting as <strong>{card.business}</strong>. <Link href="/setup" className="underline">Edit rate card</Link>
        </p>
      </header>

      <section className="space-y-2">
        <label htmlFor="enquiry" className="font-semibold">1. Paste the enquiry</label>
        <textarea id="enquiry" rows={6} maxLength={MAX_CHARS} value={enquiry} onChange={(e) => setEnquiry(e.target.value)} className="field" />
        <p className="text-right text-sm opacity-70">{enquiry.length}/{MAX_CHARS}</p>
        <button onClick={read} disabled={!enquiry.trim() || !!busy} className="btn">
          {busy === "read" ? "Reading…" : "Read enquiry"}
        </button>
      </section>

      {error && <p role="alert" className="box box-red">{error}</p>}

      {facts && <FlagBox flags={checkClaims(enquiry)} title="The enquiry asks for things to be careful about" />}

      {facts?.isSpam && <p className="box box-red">Looks like spam. No proposal written.</p>}

      {facts && !facts.isSpam && facts.tooVague && (
        <section className="space-y-2">
          <h2 className="font-semibold">Not enough to quote yet. Send a holding reply:</h2>
          <pre className="box box-amber whitespace-pre-wrap font-sans">{holding}</pre>
          <button onClick={() => navigator.clipboard.writeText(holding)} className="btn">Copy reply</button>
        </section>
      )}

      {facts && !facts.isSpam && !facts.tooVague && (
        <section className="space-y-3">
          <h2 className="font-semibold">2. Check the facts</h2>
          <fieldset>
            <legend className="text-sm font-medium">What they need</legend>
            <div className="flex flex-wrap gap-x-4">
              {NEEDS.map((n) => (
                <label key={n} className="flex min-h-11 items-center gap-2">
                  <input
                    type="checkbox"
                    checked={facts.need.includes(n)}
                    onChange={(e) => update({ need: e.target.checked ? [...facts.need, n] : facts.need.filter((x) => x !== n) })}
                  />
                  {NEED_LABELS[n]}
                </label>
              ))}
            </div>
          </fieldset>
          {TEXT_FIELDS.map(([key, label]) => (
            <label key={key} className="block text-sm font-medium">
              {label} {!facts[key] && <span className="tag">[CONFIRM]</span>}
              <input value={facts[key] ?? ""} onChange={(e) => update({ [key]: e.target.value || null })} className={`field ${facts[key] ? "" : "field-empty"}`} />
            </label>
          ))}
          {LIST_FIELDS.map(([key, label]) => (
            <label key={key} className="block text-sm font-medium">
              {label} {!facts[key].length && <span className="tag">[CONFIRM]</span>}
              <textarea rows={4} value={facts[key].join("\n")} onChange={(e) => update({ [key]: e.target.value ? e.target.value.split("\n") : [] })} className={`field ${facts[key].length ? "" : "field-empty"}`} />
            </label>
          ))}
          <div className="box text-sm">
            <p className="font-semibold">From the rate card ({RATE_CARD_LABEL.toLowerCase()})</p>
            {chosen.length ? (
              chosen.map((p) => <p key={p.id}>{p.name}: {priceText(p)}, {timeText(p)}</p>)
            ) : (
              <p>No package matches. Price and timeline will show as [CONFIRM].</p>
            )}
          </div>
          <button onClick={write} disabled={!!busy} className="btn">
            {busy === "write" ? "Writing…" : "Write proposal"}
          </button>
        </section>
      )}

      {draft && (
        <section className="space-y-3">
          <label htmlFor="draft" className="font-semibold">3. Edit and export</label>
          <textarea id="draft" rows={20} value={draft} onChange={(e) => { setDraft(e.target.value); setCopied(false); }} className="field font-mono text-sm" />
          <FlagBox flags={flags} title={blocked ? "Export blocked. Fix the red lines first." : "Check before sending"} />
          {!flags.length && <p className="box box-green">All prices and timelines match your rate card.</p>}
          <div className="flex gap-3">
            <button disabled={blocked} onClick={async () => { await navigator.clipboard.writeText(draft); setCopied(true); }} className="btn">
              {copied ? "Copied" : "Copy text"}
            </button>
            <button disabled={blocked} onClick={download} className="btn">Download .md</button>
          </div>
        </section>
      )}
    </main>
  );
}
