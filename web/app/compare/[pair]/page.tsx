import Link from "next/link";
import { notFound } from "next/navigation";
import { CasinoMark } from "@/components/CasinoMark";
import { HistoryChart } from "@/components/HistoryChart";
import { Block } from "@/components/profile/Block";
import { allPairs, comparePath } from "@/lib/compare-pairs";
import { compareData, type Cited, type Side } from "@/lib/compare";
import { getCasino } from "@/lib/casinos";
import { fmtRtp } from "@/lib/slots";
import { usd } from "@/lib/depositors";
import { fmtDate, pageMeta, SITE_URL } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return allPairs().map((p) => ({ pair: p.slug }));
}

const find = (slug: string) => allPairs().find((p) => p.slug === slug) ?? null;
const names = (a: string, b: string) => [getCasino(a)!.name, getCasino(b)!.name] as const;

// The two series colours, checked for colour-blind separation on the dark surface.
const COLORS = ["#338ced", "#e76624"] as const;

export async function generateMetadata({ params }: { params: Promise<{ pair: string }> }) {
  const p = find((await params).pair);
  if (!p) return {};
  const d = compareData(p);
  const [a, b] = names(p.a, p.b);
  const dep = d.A.deposits?.current && d.B.deposits?.current ? ` 30-day deposits ${d.A.deposits.value} vs ${d.B.deposits.value} (FairGambling).` : "";
  return pageMeta(`${a} vs ${b}: Deposits, KYC, Withdrawals & RTP Compared`, `${a} vs ${b}:${dep} Plus KYC, stated withdrawal times, bonus terms and slot RTP, each sourced.`, comparePath(p), { image: null });
}

const Src = ({ c }: { c: { sourceUrl: string | null; asOf: string | null } }) =>
  c.sourceUrl ? (
    <a href={c.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" className="mt-1 inline-block text-xs text-text-dim hover:text-accent">
      Source ↗{c.asOf ? ` · ${fmtDate(c.asOf)}` : ""}
    </a>
  ) : null;

function Cell({ c }: { c: Cited | null }) {
  if (!c) return <span className="text-sm text-text-dim">Not published</span>;
  return (
    <>
      <span className="text-sm text-text-primary">{c.value}</span>
      <br />
      <Src c={c} />
    </>
  );
}

function Fig({ f, rank }: { f: Side["deposits"]; rank: { pos: number; of: number } | null }) {
  if (!f) return <span className="text-sm text-text-dim">Not tracked</span>;
  return (
    <>
      <span className="ccs-num text-lg font-semibold text-text-primary">{f.value}</span>
      {rank && <span className="ml-2 text-xs text-text-muted">#{rank.pos} of {rank.of}</span>}
      {!f.current && <span className="ml-2 text-xs text-warning">older reading</span>}
      <br />
      <Src c={f} />
    </>
  );
}

export default async function ComparePage({ params }: { params: Promise<{ pair: string }> }) {
  const p = find((await params).pair);
  if (!p) notFound();
  const d = compareData(p);
  const { A, B } = d;
  const title = `${A.name} vs ${B.name}`;

  const rows: { k: string; a: React.ReactNode; b: React.ReactNode; note?: string }[] = [
    { k: "30-day on-chain deposits", a: <Fig f={A.deposits} rank={A.rank} />, b: <Fig f={B.deposits} rank={B.rank} />, note: "FairGambling's wallet attribution. Money in, not profit or amount wagered." },
    {
      k: "Depositors, 30 days",
      a: A.depositors ? <span className="ccs-num text-sm text-text-primary">{A.depositors.unique}<span className="block text-xs font-normal text-text-muted">{A.depositors.count} deposits, avg {usd(A.depositors.avgDeposit)}</span></span> : <span className="text-sm text-text-dim">Not tracked</span>,
      b: B.depositors ? <span className="ccs-num text-sm text-text-primary">{B.depositors.unique}<span className="block text-xs font-normal text-text-muted">{B.depositors.count} deposits, avg {usd(B.depositors.avgDeposit)}</span></span> : <span className="text-sm text-text-dim">Not tracked</span>,
      note: "Distinct depositing wallets (FairGambling). The average is our division of its totals.",
    },
    { k: "Hot-wallet balance", a: <Fig f={A.wallet} rank={A.walletRank} />, b: <Fig f={B.wallet} rank={B.walletRank} />, note: "The float kept for withdrawals, not total reserves." },
    {
      k: "KYC group",
      a: A.kyc ? <span className="text-sm text-text-primary">{A.kyc.label}{A.kyc.why && <span className="mt-1 block text-xs text-text-muted">{A.kyc.why}</span>}</span> : <span className="text-sm text-text-dim">Not classified</span>,
      b: B.kyc ? <span className="text-sm text-text-primary">{B.kyc.label}{B.kyc.why && <span className="mt-1 block text-xs text-text-muted">{B.kyc.why}</span>}</span> : <span className="text-sm text-text-dim">Not classified</span>,
      note: "Our grouping of each casino's own KYC terms; see the KYC guide.",
    },
    { k: "Withdrawal time", a: <span className="text-sm text-text-primary">{A.withdrawal}</span>, b: <span className="text-sm text-text-primary">{B.withdrawal}</span>, note: "What each casino says, not timed by us." },
    { k: "Bonus wagering", a: <span className="text-sm text-text-primary">{A.wagering}</span>, b: <span className="text-sm text-text-primary">{B.wagering}</span> },
    ...d.facts.map((f) => ({ k: f.title, a: <Cell c={f.a} />, b: <Cell c={f.b} /> })),
  ];

  const chartSeries = [A, B].map((s, i) => ({ key: s.slug, name: s.name, color: COLORS[i], points: s.depSeries.map(({ date, num, value }) => ({ date, num, value })) }));
  const hasChart = chartSeries.some((s) => s.points.length > 1);

  const ld = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    url: `${SITE_URL}${d.path}`,
    name: title,
    isPartOf: { "@id": `${SITE_URL}/#website` },
    about: [A, B].map((s) => ({ "@type": "Organization", name: s.name })),
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: "Compare", item: `${SITE_URL}/compare/` },
        { "@type": "ListItem", position: 3, name: title },
      ],
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <section className="ccs-hero relative overflow-hidden border-b border-border">
        <div aria-hidden className="ccs-grid absolute inset-0" />
        <div aria-hidden className="ccs-glow absolute left-1/2 top-[45%] h-[420px] w-[760px] -translate-x-1/2 -translate-y-1/2" />
        <div className="relative mx-auto max-w-6xl px-4 pb-10 pt-8 sm:pb-14 sm:pt-12">
          <nav aria-label="Breadcrumb" className="ccs-eyebrow">
            <Link href="/" className="hover:text-text-primary">Home</Link> <span aria-hidden>/</span> <Link href="/compare/" className="hover:text-text-primary">Compare</Link> <span aria-hidden>/</span> <span className="text-text-secondary">{title}</span>
          </nav>
          <div className="mt-6 flex items-center gap-3">
            <CasinoMark slug={A.slug} name={A.name} mono={A.mono} size={64} className="rounded-2xl" />
            <span className="ccs-display text-xl text-text-dim">vs</span>
            <CasinoMark slug={B.slug} name={B.name} mono={B.mono} size={64} className="rounded-2xl" />
          </div>
          {d.asOf && (
            <p className="ccs-eyebrow mt-6 inline-flex items-center gap-2">
              <span className="ccs-pulse" aria-hidden /> Data as of {fmtDate(d.asOf)}
            </p>
          )}
          <h1 className="ccs-display mt-2 text-4xl leading-[1.05] sm:text-6xl">{title}</h1>
          <p className="mt-4 max-w-2xl text-text-secondary sm:text-lg">On-chain deposits, KYC, withdrawals, bonus terms and slot RTP for {A.name} and {B.name}, side by side. Every figure links to where it came from.</p>
          {d.lines.length > 0 && (
            <ul className="mt-8 grid max-w-3xl gap-3">
              {d.lines.map((l) => (
                <li key={l} className="flex gap-3 text-text-secondary">
                  <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                  {l}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <Block id="side-by-side" eyebrow="Side by side" title={`${A.name} and ${B.name} on the same measures`} lede="Neither column is a recommendation. Which matters depends on how you play.">
        <div className="ccs-card min-w-0 overflow-hidden">
          <div className="grid grid-cols-2 border-b border-border sm:grid-cols-[1fr_1.3fr_1.3fr]">
            <div className="hidden sm:block" />
            {[A, B].map((s, i) => (
              <div key={s.slug} className="flex min-w-0 items-center gap-3 px-4 py-4 sm:px-5">
                <span aria-hidden className="h-3 w-3 shrink-0 rounded-full" style={{ background: COLORS[i] }} />
                <Link href={s.path} className="truncate font-semibold text-text-primary hover:text-accent">{s.name}</Link>
              </div>
            ))}
          </div>
          <dl>
            {rows.map((r) => (
              <div key={r.k} className="grid grid-cols-2 border-t border-row-divider first:border-t-0 sm:grid-cols-[1fr_1.3fr_1.3fr]">
                <dt className="col-span-2 px-4 pt-4 sm:col-span-1 sm:px-5 sm:py-4">
                  <span className="text-sm font-semibold text-text-secondary">{r.k}</span>
                  {r.note && <span className="mt-1 block text-xs text-text-dim">{r.note}</span>}
                </dt>
                <dd className="min-w-0 break-words px-4 py-3 sm:px-5 sm:py-4">{r.a}</dd>
                <dd className="min-w-0 break-words px-4 py-3 sm:px-5 sm:py-4">{r.b}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Block>

      {hasChart && (
        <Block id="history" eyebrow="Over time" title="30-day deposits, reading by reading" lede="Each point is a FairGambling figure that was current when we saved it. Weeks where a figure was held back or out of date are left out, not filled in." tint>
          <div className="ccs-card min-w-0 p-5 sm:p-6">
            <HistoryChart series={chartSeries} caption={`30-day on-chain deposits for ${A.name} and ${B.name}, FairGambling attribution, at each reading's own date.`} />
          </div>
        </Block>
      )}

      {d.shared.length > 0 && (
        <Block
          id="rtp"
          eyebrow="Slot RTP"
          title={`The same ${d.shared.length} slots, read at both`}
          lede={`A studio publishes a default RTP; a casino can run a lower version of the same game. These are the figures each casino showed for its own copy.${d.rtp.overdue ? ` Readings last taken ${fmtDate(d.rtp.last)}: historical, re-check overdue.` : ""}`}
          tint={!hasChart}
        >
          <div className="ccs-card min-w-0 overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-text-dim">
                  <th scope="col" className="px-5 py-3 font-medium">Slot</th>
                  <th scope="col" className="px-3 py-3 text-right font-medium">Studio default</th>
                  <th scope="col" className="px-3 py-3 text-right font-medium">{A.name}</th>
                  <th scope="col" className="px-5 py-3 text-right font-medium">{B.name}</th>
                </tr>
              </thead>
              <tbody>
                {d.shared.map((s) => (
                  <tr key={s.slug} className="border-t border-row-divider">
                    <th scope="row" className="px-5 py-3 text-left font-semibold text-text-primary">
                      {s.name}
                      <span className="block text-xs font-normal text-text-dim">{s.provider}</span>
                    </th>
                    <td className="ccs-num px-3 py-3 text-right text-text-muted">{fmtRtp(s.published)}</td>
                    {[s.a, s.b].map((r, i) => (
                      <td key={i} className={`ccs-num py-3 text-right ${i ? "px-5" : "px-3"}`}>
                        <span className={`font-semibold ${s.published != null && r.rtp < s.published ? "text-warning" : "text-text-primary"}`}>{fmtRtp(r.rtp)}</span>
                        <span className="block text-xs font-normal text-text-dim">{fmtDate(r.date)}</span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-text-dim">Orange: below the studio&apos;s default. Read from each casino&apos;s in-game paytable or game page. <Link href="/top-slots/" className="text-accent underline decoration-accent/50 underline-offset-2">All readings</Link></p>
        </Block>
      )}

      <Block id="next" eyebrow="Go further" title="Full profiles and other match-ups">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[A, B].map((s) => (
            <div key={s.slug} className="ccs-card flex min-w-0 flex-col gap-4 p-5 sm:flex-row sm:items-center">
              <CasinoMark slug={s.slug} name={s.name} mono={s.mono} size={48} className="rounded-xl" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-text-primary">{s.name}</p>
                <Link href={s.path} className="text-sm text-accent hover:underline">Full {s.name} stats →</Link>
              </div>
              {s.link && (
                <a href={`/go/${s.slug}/?p=compare`} rel="nofollow sponsored" className="ccs-btn-primary !py-2 text-sm">
                  Visit {s.name}
                </a>
              )}
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-text-dim">
          Visit buttons are partner links: we may earn a commission, and it never changes a figure. <Link href="/affiliate-disclosure/" className="underline">Disclosure</Link>
        </p>
        <h3 className="mt-10 text-sm font-semibold text-text-secondary">More comparisons</h3>
        <ul className="mt-3 flex flex-wrap gap-2">
          {d.related.map((r) => {
            const [a, b] = names(r.a, r.b);
            return (
              <li key={r.slug}>
                <Link href={comparePath(r)} className="inline-flex rounded-full border border-border px-3 py-1.5 text-sm text-text-secondary hover:border-accent hover:text-accent">
                  {a} vs {b}
                </Link>
              </li>
            );
          })}
        </ul>
      </Block>
    </>
  );
}
