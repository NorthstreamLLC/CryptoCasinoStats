import Link from "next/link";
import { COINS, coinPath, casinosFor, citedCount } from "@/lib/coins";
import { pageMeta } from "@/lib/site";

export const metadata = pageMeta(
  "Crypto Casinos by Coin: BTC, ETH, USDT, SOL and More",
  "Which crypto casinos list Bitcoin, Ethereum, Tether, Solana, Litecoin, Dogecoin, XRP and Tron on their own pages, with deposits, KYC and withdrawal times, plus how each network confirms transfers.",
  "/coins/",
);

export default function CoinsIndex() {
  const total = citedCount();
  return (
    <>
      <section className="ccs-hero relative overflow-hidden border-b border-border">
        <div aria-hidden className="ccs-grid absolute inset-0" />
        <div className="relative mx-auto max-w-6xl px-4 pb-10 pt-12 sm:pb-14 sm:pt-16">
          <p className="ccs-eyebrow">Coins</p>
          <h1 className="ccs-display mt-4 max-w-3xl text-[2.5rem] leading-[1.05] sm:text-6xl">Crypto casinos by coin</h1>
          <p className="mt-5 max-w-2xl text-lg text-text-secondary">
            For {total} casinos we cite the coin list on the casino&apos;s own page. Pick a coin to see which of them name it, ranked by on-chain deposits, and how that network confirms a transfer.
          </p>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {COINS.map((c) => {
            const n = casinosFor(c.ticker).length;
            return (
              <li key={c.ticker}>
                <Link href={coinPath(c.ticker)} className="ccs-card ccs-lift flex h-full flex-col p-5">
                  <span className="ccs-num text-sm font-semibold" style={{ color: c.tint }}>{c.ticker}</span>
                  <span className="mt-1 text-lg font-semibold text-text-primary">{c.name}</span>
                  <span className="mt-3 text-sm text-text-secondary">
                    <span className="ccs-num font-semibold text-text-primary">{n}</span> of {total} casinos list it
                  </span>
                  <span className="mt-1 text-xs text-text-dim">Block time: {c.blockTime}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
