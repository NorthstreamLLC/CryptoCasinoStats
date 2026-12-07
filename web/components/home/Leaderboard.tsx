"use client";

import Link from "next/link";
import { CasinoMark } from "@/components/CasinoMark";
import { useState } from "react";
import type { BoardRow, OtherRow } from "@/lib/home-data";

const fmtDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/**
 * Ranked bars, plain HTML so they render without JS and read as a list.
 * The toggle swaps the metric; each row links to the casino's stats page and
 * carries its own source and date.
 */
export function Leaderboard({ deposits, wallet, depositsOther = [], walletOther = [], asOf, since, showOther = false }: { deposits: BoardRow[]; wallet: BoardRow[]; depositsOther?: OtherRow[]; walletOther?: OtherRow[]; asOf?: string; since?: string | null; showOther?: boolean }) {
  const [metric, setMetric] = useState<"deposits" | "wallet">("deposits");
  const rows = metric === "deposits" ? deposits : wallet;
  const other = metric === "deposits" ? depositsOther : walletOther;
  const max = rows[0]?.num ?? 1;
  return (
    <div className="ccs-card overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-border px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div role="group" aria-label="Metric" className="inline-flex w-full rounded-full border border-border bg-page p-1 sm:w-auto">
          {(
            [
              ["deposits", "30-day deposits"],
              ["wallet", "Hot-wallet balance"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              aria-pressed={metric === k}
              onClick={() => setMetric(k)}
              className={`flex-1 rounded-full px-4 py-2 text-sm font-semibold transition sm:flex-none ${metric === k ? "bg-accent text-page" : "text-text-secondary hover:text-text-primary"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="text-xs text-text-dim">{rows.length > 10 ? `All ${rows.length}` : `Top ${rows.length}`} · FairGambling, every figure read {asOf ? fmtDate(asOf) : "this week"}{other.length ? ` · ${other.length} not ranked` : ""}{since && rows.some((r) => r.move) ? ` · ▲▼ rank change since ${fmtDate(since)}` : ""}</p>
      </div>
      <ol key={metric} className="divide-y divide-row-divider">
        {rows.map((r, i) => (
          <li key={r.slug} className="group relative">
            <Link href={r.path} className="grid grid-cols-[2rem_2.5rem_1fr_auto] items-center gap-x-3 gap-y-2 px-4 py-3.5 transition hover:bg-row-hover focus-visible:bg-row-hover sm:grid-cols-[2.5rem_2.75rem_10rem_1fr_7rem] sm:px-6">
              <span className="ccs-num text-sm text-text-dim">{String(i + 1).padStart(2, "0")}</span>
              <CasinoMark slug={r.slug} name={r.name} mono={r.mono} size={40} />
              <span className="flex min-w-0 items-center gap-2">
                <span className="truncate font-semibold text-text-primary">{r.name}</span>
                {since && r.move ? (
                  <span className={`ccs-num shrink-0 text-xs font-semibold ${r.move > 0 ? "text-accent-bright" : "text-warning"}`} title={`${r.move > 0 ? "Up" : "Down"} ${Math.abs(r.move)} since ${fmtDate(since)}`}>
                    <span aria-hidden>{r.move > 0 ? "▲" : "▼"}</span>
                    {Math.abs(r.move)}
                    <span className="sr-only"> {r.move > 0 ? "places up" : "places down"} since {fmtDate(since)}</span>
                  </span>
                ) : null}
              </span>
              <span className="ccs-num text-right font-semibold text-text-primary sm:order-last">{r.value}</span>
              <span className="col-span-4 h-2.5 overflow-hidden rounded-full bg-page sm:col-span-1">
                <span className="ccs-bar block h-full rounded-full" style={{ width: `${Math.max(2, (r.num / max) * 100)}%`, animationDelay: `${i * 40}ms` }} />
              </span>
            </Link>
            <a
              href={r.sourceUrl}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="absolute right-4 top-0.5 rounded-full border border-border bg-surface px-2 py-0.5 text-[11px] text-text-dim opacity-0 transition group-hover:opacity-100 focus-visible:opacity-100 sm:right-6"
            >
              {r.source} ↗ · {fmtDate(r.asOf)}
            </a>
          </li>
        ))}
      </ol>
      {other.length > 0 && <Unranked other={other} full={showOther} />}
      <div className="border-t border-border px-4 py-4 text-xs text-text-dim sm:px-6">
        Third-party wallet attribution, not our measurement; deposits are money in, not profit or amount wagered.{" "}
        <Link href="/methodology/" className="font-semibold text-accent hover:underline">What this can&apos;t tell you →</Link>
      </div>
    </div>
  );
}

/**
 * Casinos left out of the ranking. Compact: one line linking to the full list.
 * Full: two tidy groups, older FairGambling figures and other-tracker-only
 * casinos, each row with its logo, figure, source and date.
 */
function Unranked({ other, full }: { other: OtherRow[]; full: boolean }) {
  const older = other.filter((r) => r.source === "FairGambling");
  const elsewhere = other.filter((r) => r.source !== "FairGambling");
  if (!full)
    return (
      <p className="border-t border-border px-4 py-3.5 text-sm text-text-muted sm:px-6">
        {other.length} more casino{other.length > 1 ? "s" : ""} not ranked
        {older.length ? ` (${older.length} with older figures` : " ("}
        {older.length && elsewhere.length ? ", " : ""}
        {elsewhere.length ? `${elsewhere.length} covered by another tracker` : ""}).{" "}
        <Link href="/casinos/#volume" className="font-semibold text-accent hover:underline">See them all →</Link>
      </p>
    );
  return (
    <div className="grid grid-cols-1 gap-6 border-t border-border bg-page/40 px-4 py-5 sm:px-6 md:grid-cols-2">
      <UnrankedGroup title="Older figures" note="FairGambling figures not re-read this week, so they cover a different 30 days." rows={older} />
      <UnrankedGroup title="Another tracker only" note="Casinos only Tanzanite covers. Different method, so not ranked alongside FairGambling." rows={elsewhere} />
    </div>
  );
}

function UnrankedGroup({ title, note, rows }: { title: string; note: string; rows: OtherRow[] }) {
  return rows.length ? (
      <div className="min-w-0">
        <p className="text-sm font-semibold text-text-primary">{title}</p>
        <p className="mt-0.5 text-xs text-text-dim">{note}</p>
        <ul className="mt-3 divide-y divide-row-divider overflow-hidden rounded-xl border border-border">
          {rows.map((r) => (
            <li key={r.slug}>
              <Link href={r.path} className="grid grid-cols-[2rem_1fr_auto] items-center gap-3 px-3 py-2.5 hover:bg-row-hover">
                <CasinoMark slug={r.slug} name={r.name} mono={r.mono} size={28} className="rounded-lg" />
                <span className="truncate text-sm font-medium text-text-primary">{r.name}</span>
                <span className="text-right">
                  <span className="ccs-num block text-sm font-semibold text-text-primary">{r.value}</span>
                  <span className="block text-[11px] text-text-dim">{r.source}, {fmtDate(r.asOf)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    ) : null;
}
