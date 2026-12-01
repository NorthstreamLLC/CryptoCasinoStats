import { allCasinos, casinoPath } from "@/lib/casinos";
import { directoryRows } from "@/lib/directory";
import { allPairs, comparePath } from "@/lib/compare-pairs";
import { COINS, coinPath } from "@/lib/coins";
import { articles } from "@/lib/posts";
import { reportDates } from "@/lib/history";
import { fmtDate } from "@/lib/site";

export const dynamic = "force-static";

/** The header search's index: every page worth jumping to, built at deploy time. */
export function GET() {
  const rows = directoryRows();
  const name = (s: string) => allCasinos().find((o) => o.slug === s)?.name ?? s;
  const items = [
    ...allCasinos().map((o) => {
      const r = rows.find((x) => x.slug === o.slug);
      return { t: o.name, g: "Casino", u: casinoPath(o.slug), d: [r?.deposits && `${r.deposits} deposits`, r?.kyc].filter(Boolean).join(" · ") };
    }),
    ...allPairs().map((p) => ({ t: `${name(p.a)} vs ${name(p.b)}`, g: "Compare", u: comparePath(p), d: "Head to head" })),
    ...COINS.map((c) => ({ t: `${c.name} (${c.ticker}) casinos`, g: "Coin", u: coinPath(c.ticker), d: "Casinos that list it", k: c.ticker })),
    { t: "KYC guide", g: "Guide", u: "/crypto-casino-kyc/", d: "When casinos ask for ID", k: "verification id no kyc" },
    { t: "Withdrawal times", g: "Guide", u: "/crypto-casino-withdrawal-times/", d: "What each casino states", k: "payout fast instant withdraw" },
    { t: "Depositors and average deposit", g: "Guide", u: "/crypto-casino-depositors/", d: "Who deposits, how often, how much", k: "players users average" },
    { t: "Slot stats", g: "Guide", u: "/top-slots/", d: "RTP readings by casino", k: "rtp slots" },
    { t: "All casinos", g: "Guide", u: "/casinos/", d: "Deposits, hot wallets, terms", k: "leaderboard ranking" },
    { t: "Methodology", g: "Guide", u: "/methodology/", d: "Where every figure comes from", k: "sources" },
    ...reportDates().map((d) => ({ t: `Weekly report, ${fmtDate(d)}`, g: "Report", u: `/reports/${d}/`, d: "Deposit and wallet changes" })),
    ...articles().map((p) => ({ t: p.title.replace(/&#8217;/g, "'").replace(/&amp;/g, "&"), g: "Article", u: `/${p.slug}/`, d: "" })),
  ];
  return Response.json(items, { headers: { "Cache-Control": "public, max-age=3600" } });
}
