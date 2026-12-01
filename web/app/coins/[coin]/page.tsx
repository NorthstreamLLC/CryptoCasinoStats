import Link from "next/link";
import { notFound } from "next/navigation";
import { CasinoMark } from "@/components/CasinoMark";
import { Block } from "@/components/profile/Block";
import { COINS, getCoin, coinPath, casinosFor, citedCount } from "@/lib/coins";
import { fmtDate, pageMeta, SITE_URL } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return COINS.map((c) => ({ coin: c.ticker.toLowerCase() }));
}

export async function generateMetadata({ params }: { params: Promise<{ coin: string }> }) {
  const c = getCoin((await params).coin);
  if (!c) return {};
  const n = casinosFor(c.ticker).length;
  return pageMeta(
    `${c.name} (${c.ticker}) Casinos: ${n} That Accept ${c.ticker}`,
    `${n} crypto casinos whose own pages list ${c.name} (${c.ticker}), ranked by 30-day on-chain deposits, with KYC policy and stated withdrawal time. Plus how ${c.ticker} transfers confirm, from the network's own docs.`,
    coinPath(c.ticker),
  );
}

export default async function CoinPage({ params }: { params: Promise<{ coin: string }> }) {
  const c = getCoin((await params).coin);
  if (!c) notFound();
  const rows = casinosFor(c.ticker);
  const total = citedCount();
  const asOf = rows.map((r) => r.deposits?.asOf).filter((x): x is string => !!x).sort().at(-1);
  const title = `${c.name} (${c.ticker}) casinos`;

  const ld = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    url: `${SITE_URL}${coinPath(c.ticker)}`,
    name: title,
    isPartOf: { "@id": `${SITE_URL}/#website` },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: rows.length,
      itemListElement: rows.map((r, i) => ({ "@type": "ListItem", position: i + 1, name: r.name, url: `${SITE_URL}${r.path}` })),
    },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: "Coins", item: `${SITE_URL}/coins/` },
        { "@type": "ListItem", position: 3, name: title },
      ],
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <section className="ccs-hero relative overflow-hidden border-b border-border">
        <div aria-hidden className="ccs-grid absolute inset-0" />
        <div aria-hidden className="ccs-glow absolute left-1/2 top-[55%] h-[420px] w-[760px] -translate-x-1/2 -translate-y-1/2" />
        <div className="relative mx-auto max-w-6xl px-4 pb-12 pt-8 sm:pb-16 sm:pt-12">
          <nav aria-label="Breadcrumb" className="ccs-eyebrow">
            <Link href="/" className="hover:text-text-primary">Home</Link> <span aria-hidden>/</span> <Link href="/coins/" className="hover:text-text-primary">Coins</Link> <span aria-hidden>/</span> <span className="text-text-secondary">{c.ticker}</span>
          </nav>
          <div className="mt-6 flex items-center gap-4">
            <span aria-hidden className="ccs-num flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-border-strong bg-surface text-lg font-semibold" style={{ color: c.tint }}>
              {c.ticker}
            </span>
            <h1 className="ccs-display text-4xl leading-[1.05] sm:text-6xl">{title}</h1>
          </div>
          <p className="mt-5 max-w-2xl text-lg text-text-secondary">
            {rows.length} of the {total} casinos whose coin list we cite name {c.name} on their own pages. Ranked by 30-day on-chain deposits{asOf ? ` (FairGambling, ${fmtDate(asOf)})` : ""}, with each casino&apos;s KYC group and stated withdrawal time.
          </p>
          <dl className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              ["Block time", c.blockTime],
              ["Finality", c.finality],
              ["Fees", c.feeModel],
            ].map(([k, v]) => (
              <div key={k} className="ccs-card min-w-0 p-4">
                <dt className="ccs-eyebrow">{k}</dt>
                <dd className="mt-1.5 font-semibold text-text-primary">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <Block id="casinos" eyebrow={`${rows.length} casinos`} title={`Casinos that list ${c.ticker}`} lede={`A casino not listed here may still take ${c.ticker}; we list only those whose own page names it.`}>
        <div className="ccs-card min-w-0 overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-text-dim">
                <th scope="col" className="px-5 py-3 font-medium">Casino</th>
                <th scope="col" className="px-3 py-3 text-right font-medium">30-day deposits</th>
                <th scope="col" className="px-3 py-3 font-medium">KYC</th>
                <th scope="col" className="px-3 py-3 font-medium">Stated withdrawal</th>
                <th scope="col" className="px-5 py-3 font-medium">Coin list</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.slug} className="border-t border-row-divider hover:bg-row-hover">
                  <th scope="row" className="px-5 py-3 text-left">
                    <Link href={r.path} className="flex items-center gap-3 font-semibold text-text-primary hover:text-accent">
                      <CasinoMark slug={r.slug} name={r.name} mono={r.mono} size={28} className="rounded-lg" />
                      {r.name}
                    </Link>
                  </th>
                  <td className="ccs-num px-3 py-3 text-right font-semibold text-text-primary">{r.deposits?.value ?? <span className="font-normal text-text-dim">—</span>}</td>
                  <td className="px-3 py-3 text-text-secondary">{r.kyc}</td>
                  <td className="px-3 py-3 text-text-secondary">{r.withdrawal}</td>
                  <td className="px-5 py-3">
                    <a href={r.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" className="text-xs text-text-dim hover:text-accent">
                      {r.coinCount} coins ↗{r.asOf ? ` · ${fmtDate(r.asOf)}` : ""}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-text-dim">
          Deposits are FairGambling&apos;s wallet attribution across all coins, not {c.ticker} alone; — means no current figure. Withdrawal times are each casino&apos;s own claim. Check the casino&apos;s cashier for the networks it supports before sending.
        </p>
      </Block>

      <Block id="network" eyebrow={`How ${c.ticker} moves`} title={`What ${c.name}'s own docs say about transfers`} lede={c.note} tint>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {c.facts.map((f) => (
            <div key={f.label} className="ccs-card min-w-0 p-5">
              <div className="ccs-eyebrow">{f.label}</div>
              <p className="mt-2 text-sm leading-relaxed text-text-secondary">{f.text}</p>
              <a href={f.url} target="_blank" rel="noopener noreferrer nofollow" className="mt-3 inline-block break-all text-xs text-text-dim hover:text-accent">
                {new URL(f.url).hostname} ↗
              </a>
            </div>
          ))}
        </div>
      </Block>

      <Block id="more" eyebrow="Other coins" title="Casinos by coin">
        <ul className="flex flex-wrap gap-2">
          {COINS.filter((x) => x.ticker !== c.ticker).map((x) => (
            <li key={x.ticker}>
              <Link href={coinPath(x.ticker)} className="inline-flex rounded-full border border-border px-3 py-1.5 text-sm text-text-secondary hover:border-accent hover:text-accent">
                {x.name} ({x.ticker})
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-8 flex flex-wrap gap-4 text-sm font-semibold">
          <Link href="/crypto-casino-withdrawal-times/" className="text-accent hover:underline">Withdrawal times →</Link>
          <Link href="/crypto-casino-kyc/" className="text-text-secondary hover:text-text-primary">KYC guide</Link>
        </div>
      </Block>
    </>
  );
}
