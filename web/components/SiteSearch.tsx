"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Item = { t: string; g: string; u: string; d: string; k?: string };

let cache: Promise<Item[]> | null = null;
const load = () => (cache ??= fetch("/search-index.json").then((r) => (r.ok ? r.json() : [])).catch(() => ((cache = null), [])));

function score(it: Item, q: string): number {
  const t = it.t.toLowerCase();
  if (t.startsWith(q)) return 0;
  if (t.split(/[\s(]+/).some((w) => w.startsWith(q))) return 1;
  if (t.includes(q)) return 2;
  if ((it.k ?? "").toLowerCase().includes(q) || it.d.toLowerCase().includes(q)) return 3;
  return -1;
}

/** Header search: press / or Ctrl/⌘K, type a casino, coin or "stake vs", Enter to go. */
export function SiteSearch() {
  const router = useRouter();
  const dlg = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);

  const open = useCallback(() => {
    load().then(setItems);
    dlg.current?.showModal();
    setQ("");
    setSel(0);
    requestAnimationFrame(() => input.current?.focus());
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA")) {
        e.preventDefault();
        open();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return items.filter((i) => i.g === "Guide" || i.g === "Casino").slice(0, 8);
    const words = s.split(/\s+/);
    return items
      .map((it, i) => {
        // Every word has to match somewhere; the whole query decides the order.
        if (words.some((w) => score(it, w) < 0)) return { it, s: -1, i };
        const whole = score(it, s);
        return { it, s: whole < 0 ? 4 : whole, i };
      })
      .filter((x) => x.s >= 0)
      .sort((a, b) => a.s - b.s || a.i - b.i)
      .slice(0, 10)
      .map((x) => x.it);
  }, [q, items]);

  const go = (it?: Item) => {
    if (!it) return;
    dlg.current?.close();
    router.push(it.u);
  };

  return (
    <>
      <button type="button" onClick={open} className="flex shrink-0 items-center gap-2 rounded-md border border-border px-3 py-1.5 text-sm text-text-muted hover:border-border-strong hover:text-text-primary" aria-label="Search the site">
        <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <span className="hidden sm:inline">Search</span>
        <kbd className="ccs-num hidden rounded border border-border px-1.5 text-[11px] text-text-dim lg:inline">/</kbd>
      </button>
      <dialog
        ref={dlg}
        aria-label="Search"
        onClick={(e) => e.target === dlg.current && dlg.current?.close()}
        className="m-0 mx-auto mt-[10vh] w-[min(640px,calc(100vw-32px))] max-w-none rounded-2xl border border-border-strong bg-surface-raised p-0 text-text-primary shadow-2xl backdrop:bg-black/60"
      >
        <div className="flex items-center gap-3 border-b border-border px-4">
          <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="shrink-0 text-text-dim">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            ref={input}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setSel(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setSel((s) => Math.min(s + 1, results.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setSel((s) => Math.max(s - 1, 0));
              } else if (e.key === "Enter") {
                e.preventDefault();
                go(results[sel]);
              }
            }}
            placeholder="Casino, coin, “stake vs roobet”…"
            role="combobox"
            aria-expanded="true"
            aria-controls="ccs-search-list"
            aria-activedescendant={results[sel] ? `ccs-s-${sel}` : undefined}
            className="w-full bg-transparent py-4 text-base !outline-none placeholder:text-text-dim"
          />
          <kbd className="ccs-num rounded border border-border px-1.5 text-[11px] text-text-dim">esc</kbd>
        </div>
        <ul id="ccs-search-list" role="listbox" className="max-h-[60vh] overflow-y-auto p-2">
          {results.map((it, i) => (
            <li key={it.u} id={`ccs-s-${i}`} role="option" aria-selected={i === sel}>
              <a
                href={it.u}
                onClick={(e) => {
                  e.preventDefault();
                  go(it);
                }}
                onMouseMove={() => setSel(i)}
                className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 ${i === sel ? "bg-accent-wash" : ""}`}
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium text-text-primary">{it.t}</span>
                  {it.d && <span className="block truncate text-xs text-text-muted">{it.d}</span>}
                </span>
                <span className="shrink-0 text-xs text-text-dim">{it.g}</span>
              </a>
            </li>
          ))}
          {items.length > 0 && results.length === 0 && <li className="px-3 py-6 text-center text-sm text-text-muted">Nothing matches “{q}”.</li>}
          {items.length === 0 && <li className="px-3 py-6 text-center text-sm text-text-muted">Loading…</li>}
        </ul>
      </dialog>
    </>
  );
}
