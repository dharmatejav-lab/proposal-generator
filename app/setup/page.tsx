"use client";

import { useState } from "react";
import { IncludesPicker } from "@/app/components/IncludesPicker";
import { Nav } from "@/app/components/Nav";
import { DEFAULT_CARD, RATE_CARD_LABEL, SUGGESTED_EXTRAS, type Pkg, type RateCard } from "@/lib/ratecard";
import { RateCardSchema } from "@/lib/schema";
import { STORAGE_KEY, useRateCard } from "@/lib/useRateCard";

const NUMBERS = [
  ["priceMin", "Price from (₹)"],
  ["priceMax", "Price to (₹)"],
  ["timeMin", "Time from"],
  ["timeMax", "Time to"],
] as const;

export default function Setup() {
  const saved = useRateCard();
  const [edited, setEdited] = useState<RateCard | null>(null);
  const [message, setMessage] = useState("");
  const [resets, setResets] = useState(0);
  const card = edited ?? saved;

  const change = (patch: Partial<RateCard>) => {
    setEdited({ ...card, ...patch });
    setMessage("");
  };
  const changePkg = (i: number, patch: Partial<Pkg>) =>
    change({ packages: card.packages.map((p, j) => (i === j ? { ...p, ...patch } : p)) });

  function save() {
    const clean = { ...card, packages: card.packages.map((p) => ({ ...p, includes: p.includes.filter((s) => s.trim()) })) };
    const ok =
      RateCardSchema.safeParse(clean).success &&
      clean.packages.every((p) => p.priceMin <= p.priceMax && p.timeMin <= p.timeMax);
    if (!ok) return setMessage("Check the numbers: use whole numbers, with 'from' not above 'to'.");
    localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
    setEdited(clean);
    setMessage("Saved in this browser.");
  }

  function reset() {
    localStorage.removeItem(STORAGE_KEY);
    setEdited(DEFAULT_CARD);
    setResets((n) => n + 1);
    setMessage("Back to the demo card.");
  }

  return (
    <main className="mx-auto w-full max-w-6xl space-y-5 px-4 py-5 sm:px-6">
      <Nav href="/" label="← Back" />

      <header className="space-y-2 pt-1">
        <p className="label">Settings</p>
        <h1 className="font-serif text-4xl">Your <em className="text-accent">rate card</em></h1>
        <p className="box box-amber inline-block">{RATE_CARD_LABEL}</p>
      </header>

      <section className="card">
        <h2 className="title">Your business</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {([["business", "Business name"], ["site", "Website"], ["calLink", "Booking link"]] as const).map(([key, label]) => (
            <label key={key} className="block text-sm font-medium">
              {label}
              <input value={card[key]} onChange={(e) => change({ [key]: e.target.value })} className="field" />
            </label>
          ))}
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-3">
        {card.packages.map((p, i) => (
          <section key={p.id} className="card min-w-0">
            <h2 className="title">{p.name}</h2>
            <label className="block text-sm font-medium">
              Name
              <input value={p.name} onChange={(e) => changePkg(i, { name: e.target.value })} className="field" />
            </label>
            <IncludesPicker
              key={resets}
              selected={p.includes}
              suggestions={[...(DEFAULT_CARD.packages.find((d) => d.id === p.id)?.includes ?? []), ...(SUGGESTED_EXTRAS[p.id] ?? [])]}
              onChange={(includes) => changePkg(i, { includes })}
            />
            <div className="grid grid-cols-2 gap-3">
              {NUMBERS.map(([key, label]) => (
                <label key={key} className="block text-sm font-medium">
                  {label}
                  <input type="number" inputMode="numeric" min={0} value={p[key]} onChange={(e) => changePkg(i, { [key]: Number(e.target.value) })} className="field" />
                </label>
              ))}
            </div>
            <label className="block text-sm font-medium">
              Time unit
              <select value={p.timeUnit} onChange={(e) => changePkg(i, { timeUnit: e.target.value as Pkg["timeUnit"] })} className="field">
                <option value="days">days</option>
                <option value="weeks">weeks</option>
              </select>
            </label>
          </section>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button onClick={save} className="btn">Save</button>
        <button onClick={reset} className="btn-quiet">Reset to demo card</button>
        {message && <p role="status" className="text-sm">{message}</p>}
      </div>
    </main>
  );
}
