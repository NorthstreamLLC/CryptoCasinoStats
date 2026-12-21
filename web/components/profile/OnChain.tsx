import Link from "next/link";
import { fmtDate } from "@/lib/site";
import { pct } from "@/lib/history";
import type { CasinoProfileData } from "@/lib/casino-profile";
import { HistoryChart } from "@/components/HistoryChart";
import { usd } from "@/lib/depositors";

/** Where the casino sits in the deposit ranking, then every cited figure with its source. */
export function OnChain({ p }: { p: CasinoProfileData }) {
  const figs = [...p.deposits.map((f) => ({ label: "30-day deposits", f })), ...p.wallet.map((f) => ({ label: "Hot-wallet balance", f }))];
  if (!figs.length)
    return (
      <div className="ccs-card p-6 text-text-secondary">
        Neither tracker we cite publishes figures for {p.o.name} yet. We add them as soon as one does. <Link href="/casinos/#volume" className="text-accent underline decoration-accent/50 underline-offset-2">See the casinos that are tracked →</Link>
      </div>
    );
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.15fr_1fr]">
        {p.neighbours.length > 0 && (
          <div className="ccs-card min-w-0 overflow-hidden">
            <div className="border-b border-border px-5 py-4">
              <p className="text-sm font-semibold text-text-primary">Deposit ranking{p.rank ? `: #${p.rank.pos} of ${p.rank.of}` : ""}</p>
              <p className="text-xs text-text-dim">30-day deposits, FairGambling attribution</p>
            </div>
            <ol>
              {p.neighbours.map((r) => {
                const me = r.slug === p.o.slug;
                return (
                  <li key={r.slug} className={`border-t border-row-divider first:border-t-0 ${me ? "bg-accent-wash" : ""}`}>
                    <Link href={r.path} aria-current={me ? "page" : undefined} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 px-5 py-3 hover:bg-row-hover">
                      <span className={`truncate font-semibold ${me ? "text-accent-bright" : "text-text-primary"}`}>{r.name}</span>
                      <span className="ccs-num text-sm font-semibold text-text-primary">{r.value}</span>
                      <span className="col-span-2 h-2 overflow-hidden rounded-full bg-page">
                        <span className={`ccs-bar block h-full rounded-full ${me ? "" : "opacity-50"}`} style={{ width: `${Math.max(2, (r.num / p.neighbourMax) * 100)}%` }} />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </div>
        )}
        <div className="grid min-w-0 content-start gap-3">
          {figs.map(({ label, f }, i) => (
            <div key={i} className="ccs-card p-5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm text-text-muted">{label}</span>
                <span className="ccs-num text-2xl font-semibold text-text-primary">{f.value}</span>
              </div>
              {f.note && <p className="mt-1 text-xs text-accent-bright">{f.note}</p>}
              {(() => {
                const c = f.source === "FairGambling" ? (label === "30-day deposits" ? p.change.deposits : p.change.wallet) : null;
                return c?.prev && c.now.asOf === f.asOf ? (
                  <p className="mt-1 text-xs text-text-muted">
                    <span className={`ccs-num font-semibold ${c.change! > 0 ? "text-accent-bright" : "text-warning"}`}>{pct(c.change)}</span> since {c.prev.value} on {fmtDate(c.prev.asOf)}
                  </p>
                ) : null;
              })()}
              <a href={f.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" className="mt-3 inline-flex rounded-full border border-border px-2.5 py-1 text-xs text-text-dim hover:border-accent hover:text-accent">
                {f.source} ↗ · {fmtDate(f.asOf)}
              </a>
            </div>
          ))}
          {p.depositors && (
            <div className="ccs-card p-5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm text-text-muted">Depositors, 30 days</span>
                <span className="ccs-num text-2xl font-semibold text-text-primary">{p.depositors.unique}</span>
              </div>
              <p className="mt-1 text-xs text-text-muted">
                {p.depositors.count} deposits · average <span className="ccs-num">{usd(p.depositors.avgDeposit)}</span> · {p.depositors.depositsEach.toFixed(1)} per depositor
              </p>
              {p.depositors.uniqueChange != null && p.depositors.prevUnique && (
                <p className="mt-1 text-xs text-text-muted">
                  <span className={`ccs-num font-semibold ${p.depositors.uniqueChange > 0 ? "text-accent-bright" : p.depositors.uniqueChange < 0 ? "text-warning" : "text-text-secondary"}`}>{pct(p.depositors.uniqueChange)}</span> depositors since {p.depositors.prevUnique.text} on {fmtDate(p.depositors.prevUnique.date)}
                </p>
              )}
              <Link href="/crypto-casino-depositors/" className="mt-3 inline-flex text-xs text-accent hover:underline">
                Compare depositors across casinos →
              </Link>
            </div>
          )}
          <p className="text-xs leading-relaxed text-text-dim">
            Third-party wallet attribution, not our measurement. Deposits are money in, not profit or amount wagered; a hot wallet is not total reserves.{" "}
            <Link href="/methodology/" className="text-accent underline decoration-accent/50 underline-offset-2">How to read these</Link>
          </p>
        </div>
      </div>
      {p.depSeries.length > 1 && (
        <div className="ccs-card min-w-0 p-5 sm:p-6">
          <p className="text-sm font-semibold text-text-primary">30-day deposits over time</p>
          <p className="mb-4 text-xs text-text-dim">Each point is a FairGambling figure that was current when we saved it; weeks it was held back or out of date are left out.</p>
          <HistoryChart
            series={[{ key: p.o.slug, name: p.o.name, color: "#1fc96b", points: p.depSeries.map(({ date, num, value }) => ({ date, num, value })) }]}
            caption={`${p.o.name} 30-day on-chain deposits, FairGambling attribution, at each reading's own date.`}
            height={220}
          />
        </div>
      )}
    </div>
  );
}
