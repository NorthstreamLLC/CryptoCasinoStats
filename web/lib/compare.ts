import { shortFact, casinoPath } from "./casinos";
import { casinoProfile } from "./casino-profile";
import { kycTierOf, kycWhy, KYC_TIER_LABEL } from "./kyc";
import { payoutText } from "./payout";
import { wagerView } from "./wager";
import { getSpecFact } from "./spec-sheet";
import { readingsFor, getGame, SOURCE_LABEL } from "./slots";
import { rtpFreshness } from "./rtp-freshness";
import { historySeries, type SeriesPoint } from "./history";
import { isCurrent } from "./volume";
import { depositorsFor } from "./depositors";
import { fmtDate } from "./site";
import { allPairs, comparePath, type Pair } from "./compare-pairs";

/**
 * A head-to-head page for two casinos. Every value comes from the shared,
 * sourced data; the sentences are derived from those values and say only what
 * the figures show. Nothing here ranks one casino as better overall.
 */

export interface Cited {
  value: string;
  sourceUrl: string | null;
  asOf: string | null;
}

/** Spec-sheet facts shown side by side, in this order. Only rows where at least one side has a sourced fact are kept. */
const FACT_ROWS: [group: string, label: string, title: string][] = [
  ["Compliance", "Licence", "Licence"],
  ["Compliance", "Company", "Operating company"],
  ["Compliance", "KYC policy", "KYC policy (their words)"],
  ["Payouts & fees", "Stated withdrawal time", "Stated withdrawal time"],
  ["Payouts & fees", "Withdrawal fees", "Withdrawal fees"],
  ["Payouts & fees", "Minimum withdrawal", "Minimum withdrawal"],
  ["Coins & deposit limits", "Coins accepted", "Coins accepted"],
  ["Bonus terms", "Standing offer", "Standing offer"],
  ["Bonus terms", "Rakeback", "Rakeback"],
  ["Bonus terms", "VIP levels", "VIP levels"],
  ["Sportsbook", "Sportsbook", "Sportsbook"],
];

function fact(slug: string, group: string, label: string): Cited | null {
  const f = getSpecFact(slug, group, label);
  if (!f || !f.sourceUrl) return null;
  return { value: shortFact(f, 160), sourceUrl: f.sourceUrl, asOf: f.asOf ?? null };
}

function side(slug: string) {
  const p = casinoProfile(slug);
  const fg = (list: typeof p.deposits) => {
    const f = list.find((x) => x.source === "FairGambling");
    return f && Number.isFinite(f.num) ? { ...f, current: isCurrent(f.asOf) } : null;
  };
  const dep = fg(p.deposits);
  const wal = fg(p.wallet);
  const tier = kycTierOf(slug);
  return {
    slug,
    name: p.o.name,
    mono: p.o.mono,
    path: casinoPath(slug),
    link: p.link,
    deposits: dep,
    wallet: wal,
    rank: dep?.current ? p.rank : null,
    walletRank: wal?.current ? p.walletRank : null,
    kyc: tier ? { label: KYC_TIER_LABEL[tier], why: kycWhy(slug) ?? null } : null,
    withdrawal: payoutText(p.o),
    wagering: wagerView(p.o).label,
    depositors: depositorsFor(slug),
    depSeries: historySeries(slug, "deposits", dep ? { ...dep, current: dep.current } : null),
  };
}

export type Side = ReturnType<typeof side>;

const ratio = (x: number, y: number) => {
  const r = x / y;
  return r >= 10 ? `${Math.round(r)}×` : `${r.toFixed(1)}×`;
};

export function compareData(pair: Pair) {
  const A = side(pair.a);
  const B = side(pair.b);
  const both = [A, B] as const;

  const facts = FACT_ROWS.map(([g, l, title]) => ({ title, a: fact(pair.a, g, l), b: fact(pair.b, g, l) })).filter((r) => r.a || r.b);

  // Slots read at both casinos: the same game, each casino's own copy.
  const ra = new Map(readingsFor(pair.a).map((r) => [r.slotSlug, r]));
  const shared = readingsFor(pair.b)
    .filter((r) => ra.has(r.slotSlug))
    .map((rb) => {
      const r = ra.get(rb.slotSlug)!;
      const g = getGame(rb.slotSlug);
      return {
        slug: rb.slotSlug,
        name: g?.name ?? rb.slotSlug,
        provider: g?.provider ?? "",
        published: g?.rtp ?? null,
        a: { rtp: r.rtp, date: r.checkedAt, where: SOURCE_LABEL[r.source] },
        b: { rtp: rb.rtp, date: rb.checkedAt, where: SOURCE_LABEL[rb.source] },
      };
    })
    .sort((x, y) => x.name.localeCompare(y.name));
  // Status of these readings only: a mixed set says so rather than calling every row historical.
  const rtp = rtpFreshness(shared.flatMap((s) => [{ checkedAt: s.a.date }, { checkedAt: s.b.date }]));
  const rtpNote = !rtp.overdue ? "" : rtp.historical === rtp.total ? "These readings are historical and due a re-check" : `${rtp.historical} of these ${rtp.total} readings are historical and due a re-check; each shows its date`;

  // Sentences that restate the figures. Each names its source and date.
  const lines: string[] = [];
  if (A.deposits?.current && B.deposits?.current) {
    const [hi, lo] = A.deposits.num >= B.deposits.num ? [A, B] : [B, A];
    lines.push(
      `${hi.name} received ${hi.deposits!.value} in on-chain deposits over 30 days to ${lo.name}'s ${lo.deposits!.value}, ${ratio(hi.deposits!.num, lo.deposits!.num)} as much (FairGambling attribution, read ${fmtDate(hi.deposits!.asOf)}).`,
    );
  } else {
    const has = both.filter((s) => s.deposits?.current);
    const not = both.filter((s) => !s.deposits?.current);
    if (has.length === 1) lines.push(`FairGambling has a current 30-day deposit figure for ${has[0].name} (${has[0].deposits!.value}) but not for ${not[0].name}, so the two can't be compared on deposits this week.`);
  }
  if (A.wallet?.current && B.wallet?.current) {
    const [hi, lo] = A.wallet.num >= B.wallet.num ? [A, B] : [B, A];
    lines.push(`FairGambling attributes ${hi.wallet!.value} in hot-wallet balance to ${hi.name} and ${lo.wallet!.value} to ${lo.name}. A hot wallet is the float for withdrawals, not total reserves.`);
  }
  if (A.kyc && B.kyc) {
    lines.push(
      A.kyc.label === B.kyc.label
        ? `Both fall in the same KYC group on our scale: "${A.kyc.label}".`
        : `On KYC, ${A.name} is in the "${A.kyc.label}" group and ${B.name} in "${B.kyc.label}", from each casino's own terms.`,
    );
  }
  if (shared.length) {
    const aHi = shared.filter((s) => s.a.rtp > s.b.rtp).length;
    const bHi = shared.filter((s) => s.b.rtp > s.a.rtp).length;
    const eq = shared.length - aHi - bHi;
    const parts = [aHi && `${A.name} showed the higher RTP on ${aHi}`, bHi && `${B.name} on ${bHi}`, eq && `they matched on ${eq}`].filter(Boolean).join(", ");
    lines.push(`We read the RTP of ${shared.length} of the same slots at both: ${parts}${rtpNote ? `. ${rtpNote}` : ""}.`);
  }

  const asOf = [A.deposits?.asOf, B.deposits?.asOf].filter((x): x is string => !!x).sort().at(-1) ?? null;

  return {
    pair,
    A,
    B,
    facts,
    shared,
    rtp,
    rtpNote,
    lines,
    asOf,
    path: comparePath(pair),
    /** Other comparisons that include either casino. */
    related: allPairs().filter((p) => p.slug !== pair.slug && (p.a === pair.a || p.b === pair.a || p.a === pair.b || p.b === pair.b)),
  };
}

export type CompareData = ReturnType<typeof compareData>;

export type { SeriesPoint };
