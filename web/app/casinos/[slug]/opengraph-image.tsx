import { OPS, getCasino, isRootCasino } from "@/lib/casinos";
import { casinoProfile } from "@/lib/casino-profile";
import { isCurrent } from "@/lib/volume";
import { ogCard, OG_SIZE } from "@/lib/og";
import { fmtDate } from "@/lib/site";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Casino stats: 30-day on-chain deposits";

export function generateStaticParams() {
  return OPS.filter((o) => !isRootCasino(o.slug)).map((o) => ({ slug: o.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug;
  const o = getCasino(slug)!;
  const p = casinoProfile(slug);
  const dep = p.deposits.find((f) => f.source === "FairGambling");
  const cur = dep && isCurrent(dep.asOf) ? dep : null;
  return ogCard({
    eyebrow: p.rank && cur ? `#${p.rank.pos} of ${p.rank.of} by deposits` : "Casino stats",
    title: `${o.name} casino stats`,
    metric: "30-day on-chain deposits",
    rows: [{ slug, name: o.name, value: cur?.value ?? null, num: cur ? 1 : null, color: "#1fc96b" }],
    foot: cur ? `FairGambling wallet attribution, read ${fmtDate(cur.asOf)} · KYC, withdrawals, terms, every figure sourced` : "KYC, withdrawals, coins and terms, every figure sourced",
  });
}
