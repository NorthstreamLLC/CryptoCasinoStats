import Link from "next/link";
import { notFound } from "next/navigation";
import { report, reportDates, big, pct } from "@/lib/history";
import { pageMeta, fmtDate, SITE_URL } from "@/lib/site";
import { DocHero } from "@/components/doc/DocHero";
import { ReportView, summary } from "@/components/reports/ReportView";

export const dynamicParams = false;
export function generateStaticParams() {
  return reportDates().map((date) => ({ date }));
}

const title = (d: string) => `Crypto casino deposits report, ${fmtDate(d)}`;

export async function generateMetadata({ params }: { params: Promise<{ date: string }> }) {
  const r = report((await params).date);
  if (!r) return {};
  return pageMeta(title(r.date), summary(r).slice(0, 2).join(" ").slice(0, 158), `/reports/${r.date}/`, { type: "article", published: r.date, modified: r.date === "2026-12-30" ? "2026-12-31" : r.date });
}

export default async function ReportPage({ params }: { params: Promise<{ date: string }> }) {
  const r = report((await params).date);
  if (!r) notFound();
  const dates = reportDates();
  const i = dates.indexOf(r.date);
  const older = dates[i + 1];
  const newer = dates[i - 1];
  const t = r.totals;
  const ld = [
    { "@context": "https://schema.org", "@type": "Article", headline: title(r.date), datePublished: r.date, dateModified: r.date === "2026-12-30" ? "2026-12-31" : r.date, author: { "@type": "Organization", name: "Crypto Casino Stats" }, publisher: { "@id": `${SITE_URL}/#organization` }, mainEntityOfPage: `${SITE_URL}/reports/${r.date}/` },
    { "@context": "https://schema.org", "@type": "Dataset", name: title(r.date), description: "30-day on-chain deposit volume and hot-wallet balances for crypto casinos, as attributed by FairGambling, with change on the previous reading.", url: `${SITE_URL}/reports/${r.date}/`, dateModified: r.date, creator: { "@type": "Organization", name: "Crypto Casino Stats" }, isBasedOn: "https://www.fairgambling.com/" },
  ];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <DocHero
        eyebrow={
          <>
            <Link href="/reports/" className="text-accent hover:underline">Weekly report</Link>
            <span aria-hidden>·</span>
            <span>FairGambling on-chain data</span>
          </>
        }
        title={title(r.date)}
        lede={r.window ? `Figures read on ${fmtDate(r.date)}, compared like for like with our previous snapshot (${fmtDate(r.window.from)}, ${r.window.days} days earlier).` : undefined}
        wide
      >
        <div className="mt-8 grid max-w-4xl grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            [big(t.freshDeposits), "30-day deposits", `${t.fresh} casinos read ${fmtDate(r.date)}; ${r.heldBack.length} older figures left out`],
            [r.leader?.now.value ?? "—", `${r.leader?.name ?? ""}, the largest`, r.leader?.change != null ? `${pct(r.leader.change)} since ${fmtDate(r.leader.prev!.asOf)}` : "no like-for-like change"],
            [t.comparable ? pct(t.deposits / t.prevDeposits - 1) : "—", "Like-for-like change", r.window ? (t.comparable ? `${t.comparable} casinos since ${fmtDate(r.window.from)} (${r.window.days} days)` : `none comparable with ${fmtDate(r.window.from)}`) : ""],
          ].map(([v, l, f]) => (
            <div key={l} className="ccs-card p-5">
              <p className="ccs-num text-3xl font-semibold text-text-primary">{v}</p>
              <p className="mt-1.5 font-medium text-text-primary">{l}</p>
              {f && <p className="mt-1 text-xs text-text-dim">{f}</p>}
            </div>
          ))}
        </div>
      </DocHero>
      {r.date === "2026-12-30" && (
        <section className="mx-auto max-w-6xl px-4 pb-9" aria-labelledby="read-snapshot-comparison">
          <div className="ccs-card max-w-4xl p-5 sm:p-7">
            <h2 id="read-snapshot-comparison" className="text-xl font-semibold text-text-primary">What changed since December 24</h2>
            <p className="mt-3 text-text-secondary">The 30-day reading moved from $164.0M to $165.7M for Gamdom, from $320.5M to $318.1M for Roobet, and from $29.8M to $25.4M for 500 Casino. These examples use matching operator readings in the two saved FairGambling snapshots.</p>
            <p className="mt-3 text-text-secondary">The windows overlap. New transactions can enter the 30-day figure while older transactions drop out. A change between the readings describes movement in that rolling total. Use seven-day series data to measure deposits made during a specific calendar week.</p>
            <p className="mt-3 text-text-secondary">Compare the <Link href="/reports/2026-12-24/" className="text-accent hover:underline">December 24 report</Link> and see how we distinguish <Link href="/casino-hot-wallet-balance-vs-deposit-volume/" className="text-accent hover:underline">hot-wallet balances from deposit volume</Link>.</p>
          </div>
        </section>
      )}
      <ReportView r={r} />
      <nav aria-label="Other reports" className="mx-auto flex max-w-6xl justify-between gap-4 px-4 pb-16 text-sm font-semibold">
        {older ? <Link href={`/reports/${older}/`} className="text-accent hover:underline">← {fmtDate(older)}</Link> : <span />}
        <Link href="/reports/" className="text-text-secondary hover:text-text-primary">All reports</Link>
        {newer ? <Link href={`/reports/${newer}/`} className="text-accent hover:underline">{fmtDate(newer)} →</Link> : <span />}
      </nav>
    </>
  );
}
