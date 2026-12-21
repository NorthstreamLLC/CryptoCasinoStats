import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import ops from "@/data/ops.json";
import { casinoPath } from "./casinos";
import type { Operator } from "./types";

/**
 * Weekly snapshots of FairGambling's figures (data/history/onchain/*.json,
 * written by scripts/snapshot-onchain.mjs on every refresh) and the reports
 * built from them. A change is only computed between two figures with
 * different as-of dates, so a figure the refresh held back never shows up
 * as "no change this week".
 */
interface Fig {
  value: string;
  num: number;
  asOf: string;
  sourceUrl: string;
  /** FairGambling's note; for deposits, "45.9% market share · 947.9K unique depositors · 3.92M total deposits". Kept from 1 Dec 2026. */
  note?: string;
}
interface Snapshot {
  date: string;
  casinos: Record<string, { deposits?: Fig; wallet?: Fig }>;
}

const DIR = join(process.cwd(), "data", "history", "onchain");
const OPS = ops as Operator[];
const nameOf = (slug: string) => OPS.find((o) => o.slug === slug)?.name ?? slug;

export function snapshots(): Snapshot[] {
  let files: string[] = [];
  try {
    files = readdirSync(DIR).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f));
  } catch {
    return [];
  }
  return files.sort().map((f) => JSON.parse(readFileSync(join(DIR, f), "utf8")) as Snapshot);
}

export interface Move {
  slug: string;
  name: string;
  path: string;
  now: Fig;
  /** The figure from the previous snapshot, only when it was current there: like-for-like. */
  prev: Fig | null;
  /** The latest earlier figure of any date, for display when prev is null. */
  last: Fig | null;
  change: number | null; // fraction, e.g. 0.138; only between like-for-like figures
  fresh: boolean; // read in this run's window
  /** Rank among this snapshot's current figures, and among the previous snapshot's; null when not ranked there. */
  rank: number | null;
  prevRank: number | null;
}

export interface Report {
  date: string;
  prevDate: string | null;
  deposits: Move[];
  wallet: Move[];
  totals: { deposits: number; prevDeposits: number; wallet: number; prevWallet: number; comparable: number; fresh: number; freshDeposits: number };
  /** The comparison window: previous snapshot date to this one, in days. */
  window: { from: string; to: string; days: number } | null;
  risers: Move[];
  fallers: Move[];
  heldBack: Move[];
  leader: Move | null;
  sourceUrl: string;
}

/** Report dates, newest first. The oldest snapshot is the baseline, not a report. */
export const reportDates = () => snapshots().slice(1).map((s) => s.date).reverse();

const DAY = 86400000;
const days = (a: string, b: string) => Math.round((new Date(`${b}T00:00:00Z`).getTime() - new Date(`${a}T00:00:00Z`).getTime()) / DAY);
/** A figure counts for a snapshot only if it was read within a week of that snapshot's date. */
const currentIn = (f: Fig | undefined, snapDate: string): f is Fig => !!f && days(f.asOf, snapDate) <= 7 && days(f.asOf, snapDate) >= 0;

function moves(cur: Snapshot, prevs: Snapshot[], k: "deposits" | "wallet"): Move[] {
  const prevSnap = prevs.at(-1);
  const out: Move[] = Object.entries(cur.casinos)
    .filter(([, c]) => c[k])
    .map(([slug, c]) => {
      const now = c[k]!;
      const fresh = currentIn(now, cur.date);
      const p = prevSnap?.casinos[slug]?.[k];
      const prev = fresh && prevSnap && currentIn(p, prevSnap.date) && p.asOf < now.asOf ? p : null;
      let last: Fig | null = null;
      for (const s of [...prevs].reverse()) {
        const f = s.casinos[slug]?.[k];
        if (f && f.asOf < now.asOf) {
          last = f;
          break;
        }
      }
      return { slug, name: nameOf(slug), path: casinoPath(slug), now, prev, last, change: prev && prev.num > 0 ? now.num / prev.num - 1 : null, fresh, rank: null as number | null, prevRank: null as number | null };
    })
    .sort((a, b) => b.now.num - a.now.num);
  // Ranks only among figures current in their own snapshot, so a casino that
  // wasn't re-read neither holds a place nor pushes others down.
  const prevOrder = prevSnap
    ? Object.entries(prevSnap.casinos)
        .filter(([, c]) => currentIn(c[k], prevSnap.date))
        .sort((a, b) => b[1][k]!.num - a[1][k]!.num)
        .map(([slug]) => slug)
    : [];
  let n = 0;
  for (const m of out) {
    if (!m.fresh) continue;
    m.rank = ++n;
    const p = prevOrder.indexOf(m.slug);
    m.prevRank = p >= 0 ? p + 1 : null;
  }
  return out;
}

export function report(date: string): Report | null {
  const all = snapshots();
  const i = all.findIndex((s) => s.date === date);
  if (i < 1) return null;
  const cur = all[i];
  const prevs = all.slice(0, i);
  const deposits = moves(cur, prevs, "deposits");
  const wallet = moves(cur, prevs, "wallet");
  const comparable = deposits.filter((m) => m.fresh && m.change != null);
  const freshDeps = deposits.filter((m) => m.fresh);
  const prevSnap = prevs.at(-1)!;
  const sum = (xs: Move[], f: (m: Move) => number) => xs.reduce((a, m) => a + f(m), 0);
  // Movers: casinos big enough that a percentage means something ($5M+ before).
  const sized = comparable.filter((m) => (m.prev?.num ?? 0) >= 5e6);
  return {
    date,
    prevDate: prevs.at(-1)?.date ?? null,
    deposits,
    wallet,
    totals: {
      deposits: sum(comparable, (m) => m.now.num),
      prevDeposits: sum(comparable, (m) => m.prev!.num),
      wallet: sum(wallet.filter((m) => m.fresh && m.prev), (m) => m.now.num),
      prevWallet: sum(wallet.filter((m) => m.fresh && m.prev), (m) => m.prev!.num),
      comparable: comparable.length,
      fresh: freshDeps.length,
      freshDeposits: sum(freshDeps, (m) => m.now.num),
    },
    window: { from: prevSnap.date, to: date, days: days(prevSnap.date, date) },
    risers: [...sized].sort((a, b) => b.change! - a.change!).filter((m) => m.change! > 0).slice(0, 3),
    fallers: [...sized].sort((a, b) => a.change! - b.change!).filter((m) => m.change! < 0).slice(0, 3),
    heldBack: deposits.filter((m) => !m.fresh),
    leader: freshDeps[0] ?? null,
    sourceUrl: "https://www.fairgambling.com/",
  };
}

export const latestReport = () => {
  const d = reportDates()[0];
  return d ? report(d) : null;
};

/** A casino's latest change, for its profile page. */
export function latestChange(slug: string): { deposits: Move | null; wallet: Move | null } {
  const r = latestReport();
  return { deposits: r?.deposits.find((m) => m.slug === slug && m.fresh && m.change != null) ?? null, wallet: r?.wallet.find((m) => m.slug === slug && m.fresh && m.change != null) ?? null };
}

export const pct = (x: number | null, digits = 1) => (x == null ? "—" : `${x > 0 ? "+" : ""}${(x * 100).toFixed(digits)}%`);
export const big = (n: number) => (n >= 1e9 ? `$${(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : `$${(n / 1e3).toFixed(1)}K`);

export interface SeriesPoint {
  date: string; // the figure's own as-of date
  num: number;
  value: string;
  sourceUrl: string;
}

/**
 * A casino's FairGambling figures over time: one point per weekly snapshot in
 * which the figure was current (read within a week of the snapshot), plus the
 * latest daily reading when it is current and newer. Held-back or stale
 * figures are left out rather than drawn as if they were new readings.
 */
export function historySeries(slug: string, k: "deposits" | "wallet", latest?: { value: string; num: number; asOf: string; sourceUrl: string; current: boolean } | null): SeriesPoint[] {
  const pts = new Map<string, SeriesPoint>();
  for (const s of snapshots()) {
    const f = s.casinos[slug]?.[k];
    if (currentIn(f, s.date) && Number.isFinite(f.num)) pts.set(f.asOf, { date: f.asOf, num: f.num, value: f.value, sourceUrl: f.sourceUrl });
  }
  if (latest?.current && Number.isFinite(latest.num)) pts.set(latest.asOf, { date: latest.asOf, num: latest.num, value: latest.value, sourceUrl: latest.sourceUrl });
  return [...pts.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Ranks from the most recent weekly snapshot at least six days before `ref`,
 * counting only figures that were current in that snapshot, for "up 2 since
 * 30 Nov" markers next to today's ranking.
 */
export function priorRanks(k: "deposits" | "wallet", ref: string): { since: string; ranks: Map<string, number> } | null {
  const snap = [...snapshots()].reverse().find((s) => days(s.date, ref) >= 6);
  if (!snap) return null;
  const ranked = Object.entries(snap.casinos)
    .map(([slug, c]) => [slug, c[k]] as const)
    .filter(([, f]) => currentIn(f, snap.date))
    .sort((a, b) => b[1]!.num - a[1]!.num);
  return { since: snap.date, ranks: new Map(ranked.map(([slug], i) => [slug, i + 1])) };
}

/**
 * Total 30-day deposits for one fixed set of casinos across the weekly
 * snapshots: those whose FairGambling figure was current in every snapshot
 * since `from`. A fixed set keeps the line like for like; a casino missing
 * from any week is left out of every week.
 */
export function trackedTrend(from = "2026-11-18") {
  const snaps = snapshots().filter((s) => s.date >= from);
  if (snaps.length < 2) return null;
  const slugs = Object.keys(snaps.at(-1)!.casinos).filter((slug) => snaps.every((s) => currentIn(s.casinos[slug]?.deposits, s.date)));
  const points = snaps.map((s) => {
    const num = slugs.reduce((a, slug) => a + s.casinos[slug].deposits!.num, 0);
    const lead = slugs.map((slug) => ({ slug, num: s.casinos[slug].deposits!.num })).sort((a, b) => b.num - a.num)[0];
    return { date: s.date, num, value: big(num), leader: lead ? { name: nameOf(lead.slug), share: lead.num / num } : null };
  });
  return { slugs, points };
}

/** The prior weekly snapshot's deposit figure for a casino (current in that snapshot), for week-on-week comparisons. */
export function priorDeposit(slug: string, ref: string): { date: string; fig: Fig } | null {
  const snap = [...snapshots()].reverse().find((s) => days(s.date, ref) >= 6);
  const f = snap?.casinos[slug]?.deposits;
  return snap && currentIn(f, snap.date) ? { date: snap.date, fig: f } : null;
}
