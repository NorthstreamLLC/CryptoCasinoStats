import Link from "next/link";
import { CasinoMark } from "@/components/CasinoMark";
import { Block } from "@/components/profile/Block";
import { allPairs, comparePath, COMPARE_SLUGS } from "@/lib/compare-pairs";
import { getCasino } from "@/lib/casinos";
import { pageMeta } from "@/lib/site";

export const metadata = pageMeta(
  "Crypto Casino Comparisons: Head to Head",
  "Stake vs Roobet, Rainbet vs Shuffle and every other pairing of the biggest crypto casinos: on-chain deposits, KYC, withdrawals, bonus terms and slot RTP, each figure sourced.",
  "/compare/",
);

export default function CompareIndex() {
  const pairs = allPairs();
  return (
    <>
      <section className="ccs-hero relative overflow-hidden border-b border-border">
        <div aria-hidden className="ccs-grid absolute inset-0" />
        <div className="relative mx-auto max-w-6xl px-4 pb-10 pt-12 sm:pb-14 sm:pt-16">
          <p className="ccs-eyebrow">Compare</p>
          <h1 className="ccs-display mt-4 max-w-3xl text-[2.5rem] leading-[1.05] sm:text-6xl">Crypto casinos, head to head</h1>
          <p className="mt-5 max-w-2xl text-lg text-text-secondary">
            {pairs.length} side-by-side comparisons of {COMPARE_SLUGS.length} casinos: 30-day on-chain deposits, hot-wallet balance, KYC, stated withdrawal times, bonus terms and the RTP each one runs on the same slots. Updated with every data refresh.
          </p>
        </div>
      </section>
      {COMPARE_SLUGS.map((s, i) => {
        const o = getCasino(s)!;
        const mine = pairs.filter((p) => p.a === s || p.b === s);
        return (
          <Block key={s} id={s} eyebrow={`${o.name}`} title={`${o.name} compared`} tint={i % 2 === 1}>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {mine.map((p) => {
                const other = getCasino(p.a === s ? p.b : p.a)!;
                return (
                  <li key={p.slug}>
                    <Link href={comparePath(p)} className="ccs-card ccs-lift flex items-center gap-3 p-4">
                      <CasinoMark slug={o.slug} name={o.name} mono={o.mono} size={36} className="rounded-xl" />
                      <span className="text-xs text-text-dim">vs</span>
                      <CasinoMark slug={other.slug} name={other.name} mono={other.mono} size={36} className="rounded-xl" />
                      <span className="min-w-0 truncate font-semibold text-text-primary">
                        {getCasino(p.a)!.name} vs {getCasino(p.b)!.name}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Block>
        );
      })}
    </>
  );
}
