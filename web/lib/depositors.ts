import { volumeTable, isCurrent, parseMoney } from "./volume";
import { priorDeposit } from "./history";
import { getCasino, casinoPath } from "./casinos";

/**
 * Depositor figures from FairGambling's casino pages: unique depositing
 * wallets and the number of deposits over the same 30 days as the deposit
 * volume. The averages are our arithmetic on those published figures (volume
 * ÷ deposits, volume ÷ depositors), so they inherit the source's attribution
 * and its rounding. Only current figures (read within a week of the latest
 * run) are used. A "depositor" is a wallet cluster, not a verified person.
 */

const num = (s: string | undefined) => (s ? parseMoney(s.replace(/^\$?/, "$")) : NaN);

export function parseNote(note: string | undefined) {
  const share = note?.match(/([\d.]+)% market share/)?.[1];
  const uniq = note?.match(/([\d.]+[KMB]?) unique depositors/)?.[1];
  const count = note?.match(/([\d.]+[KMB]?) total deposits/)?.[1];
  return {
    share: share ? parseFloat(share) : null,
    unique: uniq ? { text: uniq, n: num(uniq) } : null,
    count: count ? { text: count, n: num(count) } : null,
  };
}

export const usd = (n: number) =>
  n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `$${(n / 1e3).toFixed(1)}K` : `$${Math.round(n).toLocaleString("en-US")}`;

export interface DepositorRow {
  slug: string;
  name: string;
  mono: string;
  path: string;
  volume: string;
  volNum: number;
  share: number | null;
  unique: string;
  uniqueNum: number;
  count: string;
  countNum: number;
  avgDeposit: number;
  perDepositor: number;
  depositsEach: number;
  asOf: string;
  sourceUrl: string;
  /** Unique depositors in the prior weekly snapshot (its own trailing 30 days), when it kept them. */
  prevUnique: { n: number; text: string; date: string } | null;
  uniqueChange: number | null;
}

export function depositorRows(): DepositorRow[] {
  return volumeTable()
    .map((r) => {
      const f = r.deposits.find((x) => x.source === "FairGambling");
      if (!f || !Number.isFinite(f.num) || !isCurrent(f.asOf)) return null;
      const p = parseNote(f.note);
      if (!p.unique || !p.count || !(p.unique.n > 0) || !(p.count.n > 0)) return null;
      const o = getCasino(r.slug);
      const prior = priorDeposit(r.slug, f.asOf);
      const pu = prior ? parseNote(prior.fig.note).unique : null;
      const prevUnique = prior && pu && pu.n > 0 ? { n: pu.n, text: pu.text, date: prior.date } : null;
      return {
        slug: r.slug,
        name: r.name,
        mono: o?.mono ?? "",
        path: casinoPath(r.slug),
        volume: f.value,
        volNum: f.num,
        share: p.share,
        unique: p.unique.text,
        uniqueNum: p.unique.n,
        count: p.count.text,
        countNum: p.count.n,
        avgDeposit: f.num / p.count.n,
        perDepositor: f.num / p.unique.n,
        depositsEach: p.count.n / p.unique.n,
        asOf: f.asOf,
        sourceUrl: f.sourceUrl,
        prevUnique,
        uniqueChange: prevUnique ? p.unique.n / prevUnique.n - 1 : null,
      };
    })
    .filter((x): x is DepositorRow => !!x)
    .sort((a, b) => b.volNum - a.volNum);
}

export const depositorsFor = (slug: string) => depositorRows().find((r) => r.slug === slug) ?? null;
