import Link from "next/link";
import { report, reportDates, big, pct, trackedTrend } from "@/lib/history";
import { HistoryChart } from "@/components/HistoryChart";
import { pageMeta, fmtDate } from "@/lib/site";
import { DocHero } from "@/components/doc/DocHero";

export const metadata = pageMeta("Weekly crypto casino reports", "Every week: 30-day on-chain deposits and hot-wallet balances for crypto casinos, the biggest risers and fallers, each figure sourced and dated.", "/reports/");

export default function ReportsIndex() {
  const rs = reportDates().map((d) => report(d)!).filter(Boolean);
  const trend = trackedTrend();
  const first = trend?.points[0];
  const last = trend?.points.at(-1);
  return (
    <>
      <DocHero eyebrow={<span>Weekly report · {rs.length} published</span>} title="Weekly crypto casino reports" lede="We re-read the on-chain figures for every casino FairGambling covers every day, and once a week publish what moved: total deposits, the leaders, and the biggest risers and fallers." wide />
      {trend && first && last && (
        <section className="mx-auto max-w-6xl px-4 pt-12 sm:pt-16">
          <div className="ccs-card min-w-0 p-5 sm:p-6">
            <p className="ccs-eyebrow">Week by week</p>
            <h2 className="ccs-display mt-2 text-2xl sm:text-3xl">
              The same {trend.slugs.length} casinos: {first.value} to {last.value} ({pct(last.num / first.num - 1)})
            </h2>
            <p className="mt-2 max-w-3xl text-sm text-text-secondary">
              Total 30-day on-chain deposits at each weekly snapshot since {fmtDate(first.date)}, counting only the casinos FairGambling had a current figure for every week, so each point adds up the same casinos.
              {last.leader ? ` ${last.leader.name} accounted for ${(last.leader.share * 100).toFixed(1)}% of the latest total${first.leader ? `, against ${(first.leader.share * 100).toFixed(1)}% on ${fmtDate(first.date)}` : ""}.` : ""}
            </p>
            <div className="mt-5">
              <HistoryChart
                series={[{ key: "total", name: `${trend.slugs.length} casinos`, color: "#1fc96b", points: trend.points.map(({ date, num, value }) => ({ date, num, value })) }]}
                caption={`Total 30-day on-chain deposits for the same ${trend.slugs.length} casinos at each weekly snapshot, FairGambling attribution.`}
                height={240}
              />
            </div>
          </div>
        </section>
      )}
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-3 px-4 py-12 sm:py-16 md:grid-cols-2">
        {rs.map((r, i) => (
          <Link key={r.date} href={`/reports/${r.date}/`} className={`ccs-card ccs-lift block p-6 ${i === 0 ? "ccs-card-glow md:col-span-2" : ""}`}>
            <p className="ccs-eyebrow">{i === 0 ? "Latest · " : ""}{fmtDate(r.date)}</p>
            <h2 className="ccs-display mt-2 text-2xl">Crypto casino deposits report, {fmtDate(r.date)}</h2>
            <p className="mt-3 text-text-secondary">
              <span className="ccs-num font-semibold text-text-primary">{big(r.totals.freshDeposits)}</span> in 30-day deposits across {r.totals.fresh} casinos read {fmtDate(r.date)}
              {r.totals.comparable ? <>; {pct(r.totals.deposits / r.totals.prevDeposits - 1)} like for like since {fmtDate(r.window!.from)}</> : null}
              {r.risers[0] ? <>. Biggest rise: {r.risers[0].name} {pct(r.risers[0].change)}</> : null}
              {r.fallers[0] ? <>; biggest fall: {r.fallers[0].name} {pct(r.fallers[0].change)}</> : null}.
            </p>
          </Link>
        ))}
        {rs.length === 0 && <p className="text-text-muted">The first report is published after the next weekly refresh.</p>}
      </div>
    </>
  );
}
