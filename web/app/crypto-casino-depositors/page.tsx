import Link from "next/link";
import { Block } from "@/components/profile/Block";
import { DepositorTable } from "@/components/DepositorTable";
import { depositorRows, usd } from "@/lib/depositors";
import { fmtDate, pageMeta, SITE_URL } from "@/lib/site";
import { datasetLd } from "@/lib/dataset-ld";

/** Casinos large enough for an average to mean something. */
const SIZED = 5e6;

export function generateMetadata() {
  const rows = depositorRows();
  const top = [...rows].sort((a, b) => b.uniqueNum - a.uniqueNum)[0];
  return pageMeta(
    "Crypto Casino Depositors and Average Deposit Size",
    `How many people deposit at each crypto casino, how often, and how much: ${rows.length} casinos from on-chain data${top ? `, led by ${top.name} with ${top.unique} depositors` : ""}.`,
    "/crypto-casino-depositors/",
  );
}

export default function DepositorsPage() {
  const rows = depositorRows();
  const sized = rows.filter((r) => r.volNum >= SIZED);
  const by = (k: "uniqueNum" | "avgDeposit" | "depositsEach" | "perDepositor", list = sized) => [...list].sort((a, b) => b[k] - a[k]);
  const most = by("uniqueNum", rows)[0];
  const bigAvg = by("avgDeposit")[0];
  const smallAvg = by("avgDeposit").at(-1);
  const often = by("depositsEach")[0];
  const asOf = rows.map((r) => r.asOf).sort().at(-1);
  const medianAvg = (() => {
    const v = sized.map((r) => r.avgDeposit).sort((a, b) => a - b);
    return v.length ? (v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2) : null;
  })();

  const facts = [
    most && { k: "Most depositors", v: most.unique, s: `${most.name}, ${most.count} deposits in 30 days` },
    bigAvg && { k: "Largest average deposit", v: usd(bigAvg.avgDeposit), s: `${bigAvg.name}: ${bigAvg.volume} over ${bigAvg.count} deposits` },
    smallAvg && { k: "Smallest average deposit", v: usd(smallAvg.avgDeposit), s: `${smallAvg.name}: ${smallAvg.volume} over ${smallAvg.count} deposits` },
    often && { k: "Most deposits per depositor", v: often.depositsEach.toFixed(1), s: `${often.name}, in 30 days` },
  ].filter(Boolean) as { k: string; v: string; s: string }[];

  const ld = [
    { "@context": "https://schema.org", "@type": "WebPage", url: `${SITE_URL}/crypto-casino-depositors/`, name: "Crypto casino depositors and average deposit size", isPartOf: { "@id": `${SITE_URL}/#website` } },
    datasetLd({
      name: "Crypto casino depositors, deposit counts and average deposit size",
      description: `Unique depositing wallets and number of deposits over 30 days for ${rows.length} crypto casinos as published by FairGambling, read daily, with average deposit and deposits per depositor calculated from those totals.`,
      path: "/crypto-casino-depositors/",
      dateModified: asOf ?? "",
      keywords: ["crypto casino", "depositors", "average deposit", "on-chain"],
      measured: ["Unique depositors (30 days)", "Number of deposits (30 days)", "30-day deposit volume (USD)", "Average deposit (USD)", "Deposits per depositor"],
      basedOn: ["https://www.fairgambling.com/"],
    }),
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <section className="ccs-hero relative overflow-hidden border-b border-border">
        <div aria-hidden className="ccs-grid absolute inset-0" />
        <div aria-hidden className="ccs-glow absolute left-1/2 top-[55%] h-[420px] w-[760px] -translate-x-1/2 -translate-y-1/2" />
        <div className="relative mx-auto max-w-6xl px-4 pb-12 pt-12 sm:pb-16 sm:pt-16">
          <p className="ccs-eyebrow inline-flex items-center gap-2">
            <span className="ccs-pulse" aria-hidden /> Depositors{asOf ? ` · FairGambling, ${fmtDate(asOf)}` : ""}
          </p>
          <h1 className="ccs-display mt-5 max-w-4xl text-[2.5rem] leading-[1.03] sm:text-6xl">Who deposits, how often, and how much</h1>
          <p className="mt-5 max-w-2xl text-lg text-text-secondary">
            Deposit volume says how much money reaches a casino. The number of depositors and deposits behind it says what kind of casino it is: many small deposits, or fewer large ones. {rows.length} casinos, last 30 days, updated daily.
          </p>
          <ul className="mt-9 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {facts.map((f) => (
              <li key={f.k} className="ccs-card min-w-0 p-5">
                <span className="ccs-num block text-3xl font-semibold text-text-primary">{f.v}</span>
                <span className="mt-1.5 block font-medium text-text-primary">{f.k}</span>
                <span className="mt-1 block text-xs text-text-dim">{f.s}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-text-dim">Averages use casinos with $5M+ in 30-day deposits{medianAvg ? `; their median average deposit is ${usd(medianAvg)}` : ""}.</p>
        </div>
      </section>

      <Block id="table" eyebrow={`${rows.length} casinos`} title="Every tracked casino" lede="Sort by any column. Averages are our division of FairGambling's published totals, so they carry its rounding. The week column compares unique depositors with our previous weekly snapshot; both are trailing 30-day counts.">
        <DepositorTable rows={rows} />
      </Block>

      <Block id="read" eyebrow="How to read this" title="What these numbers are, and aren't" tint>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            ["A depositor is a wallet cluster", "FairGambling counts the distinct sending wallets it attributes to each casino. One person with two wallets counts twice; deposits through an exchange may group many people. Counts are not verified players, and the same person can appear at several casinos, so the counts don't add up across casinos."],
            ["Averages are arithmetic, not data", "Average deposit is 30-day volume divided by the number of deposits. Per depositor is volume divided by unique depositors. Both use FairGambling's rounded figures (\"56.7K\"), so treat the last digit loosely."],
            ["Deposits are money in, not profit", "None of this measures what a casino keeps or pays out. A high average deposit can mean a few large players or a high-limit audience; it says nothing about fairness or safety."],
          ].map(([h, b]) => (
            <div key={h} className="ccs-card min-w-0 p-5">
              <h3 className="font-semibold text-text-primary">{h}</h3>
              <p className="mt-2 text-sm leading-relaxed text-text-secondary">{b}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 text-sm text-text-secondary">
          Source: each casino&apos;s page on{" "}
          <a href="https://www.fairgambling.com/" target="_blank" rel="noopener noreferrer nofollow" className="text-accent underline decoration-accent/50 underline-offset-2">
            FairGambling
          </a>
          , read daily. Only figures read in the last week are shown. <Link href="/methodology/" className="text-accent underline decoration-accent/50 underline-offset-2">Methodology</Link>
        </p>
      </Block>
    </>
  );
}
