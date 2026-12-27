"use client";

import { useState } from "react";

const MAX_SELECTED = 10; // same limit as RateCardSchema

/** What a package includes, as cards to tap on or off, plus your own. */
export function IncludesPicker({
  selected,
  suggestions,
  onChange,
}: {
  selected: string[];
  suggestions: string[];
  onChange: (next: string[]) => void;
}) {
  // Every card seen on this visit, so an unticked one stays on screen.
  const [seen, setSeen] = useState<string[]>([]);
  const [text, setText] = useState("");
  const options = [...new Set([...suggestions, ...seen, ...selected])].filter((s) => s.trim());
  const full = selected.length >= MAX_SELECTED;

  function toggle(item: string) {
    setSeen(options);
    onChange(selected.includes(item) ? selected.filter((s) => s !== item) : [...selected, item]);
  }

  function add() {
    const typed = text.trim();
    if (!typed || full) return;
    const item = options.find((o) => o.toLowerCase() === typed.toLowerCase()) ?? typed;
    setSeen([...options, item]);
    if (!selected.includes(item)) onChange([...selected, item]);
    setText("");
  }

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">
        Includes <span className="font-mono text-xs text-muted">{selected.length}/{MAX_SELECTED}</span>
      </legend>
      {options.map((item) => {
        const on = selected.includes(item);
        return (
          <button
            key={item}
            type="button"
            aria-pressed={on}
            disabled={!on && full}
            onClick={() => toggle(item)}
            className={`flex min-h-11 w-full items-start gap-2 rounded-xl border px-3 py-2 text-left text-sm break-words disabled:cursor-not-allowed disabled:opacity-40 ${on ? "border-accent bg-accent/10" : "border-line text-muted"}`}
          >
            <span aria-hidden className="w-4 shrink-0">{on ? "✓" : "+"}</span>
            <span className="min-w-0">{item}</span>
          </button>
        );
      })}
      <div className="flex gap-2">
        <input
          aria-label="Add your own item"
          placeholder="Add your own"
          maxLength={200}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") add();
          }}
          className="field min-w-0 flex-1"
        />
        <button type="button" onClick={add} disabled={!text.trim() || full} className="btn-quiet disabled:cursor-not-allowed disabled:opacity-40">
          Add
        </button>
      </div>
    </fieldset>
  );
}
