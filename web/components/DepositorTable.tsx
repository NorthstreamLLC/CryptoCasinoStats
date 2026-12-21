"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CasinoMark } from "@/components/CasinoMark";
import type { DepositorRow } from "@/lib/depositors";

const usd = (n: number) => (n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `$${(n / 1e3).toFixed(1)}K` : `$${Math.round(n).toLocaleString("en-US")}`);

const COLS = [
  { key: "volNum", label: "30-day deposits", show: (r: DepositorRow) => r.volume },
  { key: "uniqueNum", label: "Depositors", show: (r: DepositorRow) => r.unique },
  {
    key: "uniqueChange",
    label: "Depositors, week",
    show: (r: DepositorRow) =>
      r.uniqueChange == null ? <span className="text-text-dim">—</span> : (
        <span className={r.uniqueChange > 0 ? "text-accent-bright" : r.uniqueChange < 0 ? "text-warning" : ""} title={`${r.prevUnique!.text} on ${r.prevUnique!.date}`}>
          {r.uniqueChange > 0 ? "+" : ""}
          {(r.uniqueChange * 100).toFixed(1)}%
        </span>
      ),
  },
  { key: "countNum", label: "Deposits", show: (r: DepositorRow) => r.count },
  { key: "avgDeposit", label: "Avg deposit", show: (r: DepositorRow) => usd(r.avgDeposit) },
  { key: "perDepositor", label: "Per depositor", show: (r: DepositorRow) => usd(r.perDepositor) },
  { key: "depositsEach", label: "Deposits each", show: (r: DepositorRow) => r.depositsEach.toFixed(1) },
] as const;
type Key = (typeof COLS)[number]["key"];

/** Sortable depositor table. The bar shows the sorted column, scaled to its largest value. */
export function DepositorTable({ rows }: { rows: DepositorRow[] }) {
  const [key, setKey] = useState<Key>("volNum");
  const [small, setSmall] = useState(false);
  const val = (r: DepositorRow) => r[key] ?? -Infinity;
  const shown = useMemo(() => rows.filter((r) => small || r.volNum >= 1e6).sort((a, b) => (b[key] ?? -Infinity) - (a[key] ?? -Infinity)), [rows, key, small]);
  const max = Math.max(...shown.map((r) => Math.abs(r[key] ?? 0)), 1e-9);
  const hidden = rows.length - rows.filter((r) => r.volNum >= 1e6).length;

  return (
    <div className="min-w-0">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="text-xs text-text-dim">Sort by</span>
        {COLS.map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => setKey(c.key)}
            aria-pressed={key === c.key}
            className={`rounded-full border px-3 py-1 text-sm ${key === c.key ? "border-accent bg-accent-wash text-text-primary" : "border-border text-text-secondary hover:border-border-strong"}`}
          >
            {c.label}
          </button>
        ))}
      </div>
      <div className="ccs-card min-w-0 overflow-x-auto">
        <table className="w-full min-w-[860px] text-sm">
          <thead>
            <tr className="border-b border-border text-xs text-text-dim">
              <th scope="col" className="w-10 px-4 py-3 text-left font-medium">#</th>
              <th scope="col" className="px-3 py-3 text-left font-medium">Casino</th>
              {COLS.map((c) => (
                <th key={c.key} scope="col" aria-sort={key === c.key ? "descending" : undefined} className={`px-3 py-3 text-right font-medium ${key === c.key ? "text-text-primary" : ""}`}>
                  <button type="button" onClick={() => setKey(c.key)} className="hover:text-text-primary">
                    {c.label}
                    {key === c.key && " ↓"}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((r, i) => (
              <tr key={r.slug} className="border-t border-row-divider hover:bg-row-hover">
                <td className="ccs-num px-4 py-2.5 text-text-dim">{i + 1}</td>
                <th scope="row" className="px-3 py-2.5 text-left">
                  <Link href={r.path} className="flex items-center gap-2.5 font-semibold text-text-primary hover:text-accent">
                    <CasinoMark slug={r.slug} name={r.name} mono={r.mono} size={24} className="rounded-md" />
                    <span className="truncate">{r.name}</span>
                  </Link>
                  <span className="mt-1.5 block h-1.5 w-full max-w-[180px] overflow-hidden rounded-full bg-page" aria-hidden>
                    <span className="ccs-bar block h-full rounded-full" style={{ width: `${Math.max(2, (Math.max(0, val(r)) / max) * 100)}%` }} />
                  </span>
                </th>
                {COLS.map((c) => (
                  <td key={c.key} className={`ccs-num px-3 py-2.5 text-right ${key === c.key ? "font-semibold text-text-primary" : "text-text-secondary"}`}>
                    {c.show(r)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {hidden > 0 && (
        <button type="button" onClick={() => setSmall((s) => !s)} className="mt-3 text-sm text-accent hover:underline">
          {small ? "Hide" : "Show"} {hidden} casinos under $1M in deposits
        </button>
      )}
    </div>
  );
}
