import Link from "next/link";
import { CasinoMark } from "@/components/CasinoMark";
import { Block } from "@/components/profile/Block";
import { allCasinos, casinoPath, shortFact } from "@/lib/casinos";
import { payoutView } from "@/lib/payout";
import { getSpecFact } from "@/lib/spec-sheet";
import { volumeFor, isCurrent } from "@/lib/volume";
import { fmtDate, pageMeta, SITE_URL } from "@/lib/site";

/**
 * Every casino's own stated withdrawal time, grouped by the slowest end of
 * what it states. These are claims from each casino's pages, not timings:
 * the page says so at the top and on every card.
 */

const BANDS: { id: string; title: string; lede: string; test: (m: number | null, stated: boolean) => boolean }[] = [
  { id: "instant", title: "Says instant", lede: "The casino states crypto withdrawals are instant, sometimes for named coins only.", test: (m) => m === 0 },
  { id: "minutes", title: "Says within 15 minutes", lede: "The slowest end of the stated range is 15 minutes or less.", test: (m) => m != null && m > 0 && m <= 15 },
  { id: "hour", title: "Says within an hour", lede: "The slowest end of the stated range is between 15 minutes and an hour.", test: (m) => m != null && m > 15 && m <= 60 },
  { id: "day", title: "Says within a day", lede: "The stated range runs up to 24 hours.", test: (m) => m != null && m > 60 && m <= 1440 },
  { id: "longer", title: "Says it can take days", lede: "The stated range, or a term elsewhere in the casino's own pages, allows more than a day.", test: (m) => m != null && m > 1440 },
  { id: "open", title: "No upper limit stated", lede: "The casino describes its speed without giving a slowest case, so we don't place it in a band.", test: (m, s) => m == null && s },
];

/** The fact's own wording, cut at a word boundary when long. */
function clip(v: string | undefined, max: number): string | null {
  if (!v) return null;
  const t = v.trim().replace(/[;,]$/, "");
  return t.length > max ? `${t.slice(0, max).replace(/\s+\S*$/, "").replace(/[\s,;:(-]+$/, "")}…` : t;
}

function rows() {
  return allCasinos().map((o) => {
    const v = payoutView(o);
    const f = getSpecFact(o.slug, "Payouts & fees", "Stated withdrawal time");
    const fee = getSpecFact(o.slug, "Payouts & fees", "Withdrawal fees");
    const min = getSpecFact(o.slug, "Payouts & fees", "Minimum withdrawal");
    const w = volumeFor(o.slug)?.wallet.find((x) => x.source === "FairGambling");
    return {
      o,
      label: v.label,
      mins: v.mins,
      stated: v.kind !== "none",
      detail: f ? clip(shortFact(f, 400), 220) : null,
      sourceUrl: f?.sourceUrl ?? null,
      asOf: f?.asOf ?? null,
      fee: fee?.sourceUrl ? clip(fee.value, 110) : null,
      min: min?.sourceUrl ? clip(min.value, 110) : null,
      wallet: w && isCurrent(w.asOf) ? w : null,
    };
  });
}

export function generateMetadata() {
  const all = rows();
  const n = all.filter((r) => r.stated).length;
  const instant = all.filter((r) => r.mins === 0).length;
  return pageMeta(
    "Crypto Casino Withdrawal Times: What Each Casino States",
    `How fast do crypto casinos pay out? The stated withdrawal time of ${n} casinos (${instant} say instant), grouped by their slowest stated case, with fees, minimums and each casino's own source.`,
    "/crypto-casino-withdrawal-times/",
  );
}

export default function WithdrawalTimesPage() {
  const all = rows();
  const stated = all.filter((r) => r.stated);
  const none = all.filter((r) => !r.stated);
  const groups = BANDS.map((b) => ({ ...b, rows: all.filter((r) => b.test(r.mins, r.stated)).sort((a, z) => (a.mins ?? 1e9) - (z.mins ?? 1e9) || a.o.name.localeCompare(z.o.name)) })).filter((g) => g.rows.length);
  const latest = stated.map((r) => r.asOf).filter((x): x is string => !!x).sort().at(-1);

  const ld = { "@context": "https://schema.org", "@type": "WebPage", url: `${SITE_URL}/crypto-casino-withdrawal-times/`, name: "Crypto casino withdrawal times", isPartOf: { "@id": `${SITE_URL}/#website` } };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <section className="ccs-hero relative overflow-hidden border-b border-border">
        <div aria-hidden className="ccs-grid absolute inset-0" />
        <div aria-hidden className="ccs-glow absolute left-1/2 top-[55%] h-[420px] w-[760px] -translate-x-1/2 -translate-y-1/2" />
        <div className="relative mx-auto max-w-6xl px-4 pb-12 pt-12 sm:pb-16 sm:pt-16">
          <p className="ccs-eyebrow inline-flex items-center gap-2">
            <span className="ccs-pulse" aria-hidden /> Withdrawals{latest ? ` · terms read up to ${fmtDate(latest)}` : ""}
          </p>
          <h1 className="ccs-display mt-5 max-w-4xl text-[2.5rem] leading-[1.03] sm:text-6xl">How fast do crypto casinos say they pay out?</h1>
          <p className="mt-5 max-w-2xl text-lg text-text-secondary">
            {stated.length} of {all.length} casinos we track publish a withdrawal time. Here is each one in its own words, grouped by the slowest case it states, with withdrawal fees, minimums and the page it came from.
          </p>
          <ul className="mt-9 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {groups.map((g) => (
              <li key={g.id}>
                <a href={`#${g.id}`} className="ccs-card ccs-lift block h-full p-4">
                  <span className="ccs-num block text-3xl font-semibold text-text-primary">{g.rows.length}</span>
                  <span className="mt-1 block text-sm font-medium text-text-secondary">{g.title}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-b border-border bg-section">
        <div className="mx-auto max-w-6xl px-4 py-8">
          <p className="max-w-3xl text-sm leading-relaxed text-text-secondary">
            <strong className="text-text-primary">These are claims, not timings.</strong> Each time is what the casino states on its own pages; we have not timed them. Real times depend on the coin and network, the amount, whether a manual review or KYC check is triggered, and the casino&apos;s queue. Where a casino&apos;s pages give two different times, we place it by the slower one. A hot-wallet balance, where shown, is FairGambling&apos;s figure for the funds the casino keeps on hand to pay withdrawals.
          </p>
        </div>
      </section>

      {groups.map((g, i) => (
        <Block key={g.id} id={g.id} eyebrow={`${g.rows.length} ${g.rows.length === 1 ? "casino" : "casinos"}`} title={g.title} lede={g.lede} tint={i % 2 === 1}>
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {g.rows.map((r) => (
              <li key={r.o.slug} className="ccs-card flex min-w-0 flex-col p-5">
                <div className="flex items-center gap-3">
                  <CasinoMark slug={r.o.slug} name={r.o.name} mono={r.o.mono} size={40} className="rounded-xl" />
                  <Link href={casinoPath(r.o.slug)} className="min-w-0 flex-1 truncate text-lg font-semibold text-text-primary hover:text-accent">
                    {r.o.name}
                  </Link>
                  <span className="ccs-num shrink-0 text-right text-sm font-semibold text-text-primary">{r.label}</span>
                </div>
                {r.detail && <p className="mt-3 text-sm leading-relaxed text-text-muted">{r.detail}</p>}
                {(r.fee || r.min || r.wallet) && (
                  <dl className="mt-3 grid gap-1.5 text-sm">
                    {r.fee && (
                      <div className="flex gap-2">
                        <dt className="w-20 shrink-0 sm:w-28 text-text-dim">Fees</dt>
                        <dd className="min-w-0 text-text-secondary">{r.fee}</dd>
                      </div>
                    )}
                    {r.min && (
                      <div className="flex gap-2">
                        <dt className="w-20 shrink-0 sm:w-28 text-text-dim">Minimum</dt>
                        <dd className="min-w-0 text-text-secondary">{r.min}</dd>
                      </div>
                    )}
                    {r.wallet && (
                      <div className="flex gap-2">
                        <dt className="w-20 shrink-0 sm:w-28 text-text-dim">Hot wallet</dt>
                        <dd className="min-w-0 text-text-secondary">
                          <span className="ccs-num">{r.wallet.value}</span>{" "}
                          <a href={r.wallet.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" className="text-xs text-text-dim hover:text-accent">
                            FairGambling ↗ {fmtDate(r.wallet.asOf)}
                          </a>
                        </dd>
                      </div>
                    )}
                  </dl>
                )}
                <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-4 text-xs">
                  {r.sourceUrl && (
                    <a href={r.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" className="text-text-dim hover:text-accent">
                      {r.o.name}&apos;s own page ↗{r.asOf ? ` · read ${fmtDate(r.asOf)}` : ""}
                    </a>
                  )}
                  <Link href={casinoPath(r.o.slug)} className="text-accent hover:underline">Full stats →</Link>
                </div>
              </li>
            ))}
          </ul>
        </Block>
      ))}

      <section className="mx-auto max-w-6xl px-4 pb-16 pt-4">
        {none.length > 0 && (
          <p className="mb-6 text-sm text-text-muted">
            No withdrawal time published that we could find: {none.map((r, i) => (
              <span key={r.o.slug}>
                {i > 0 && ", "}
                <Link href={casinoPath(r.o.slug)} className="text-text-secondary underline decoration-border-strong underline-offset-2 hover:text-accent">{r.o.name}</Link>
              </span>
            ))}.
          </p>
        )}
        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-section p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-text-secondary">Withdrawal speed is one measure. See how casinos handle verification, which often decides how fast a first withdrawal clears.</p>
          <div className="flex shrink-0 gap-4 text-sm font-semibold">
            <Link href="/crypto-casino-kyc/" className="text-accent hover:underline">KYC guide →</Link>
            <Link href="/compare/" className="text-text-secondary hover:text-text-primary">Comparisons</Link>
          </div>
        </div>
      </section>
    </>
  );
}
