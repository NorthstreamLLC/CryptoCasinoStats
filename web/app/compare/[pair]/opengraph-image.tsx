import { allPairs } from "@/lib/compare-pairs";
import { compareData } from "@/lib/compare";
import { ogCard, OG_SIZE } from "@/lib/og";
import { fmtDate } from "@/lib/site";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Head-to-head comparison: 30-day on-chain deposits";

export function generateStaticParams() {
  return allPairs().map((p) => ({ pair: p.slug }));
}

export default async function Image({ params }: { params: Promise<{ pair: string }> }) {
  const slug = (await params).pair;
  const p = allPairs().find((x) => x.slug === slug)!;
  const d = compareData(p);
  const COLORS = ["#338ced", "#e76624"];
  return ogCard({
    eyebrow: "Head to head",
    title: `${d.A.name} vs ${d.B.name}`,
    metric: "30-day on-chain deposits",
    rows: [d.A, d.B].map((s, i) => ({ slug: s.slug, name: s.name, value: s.deposits?.current ? s.deposits.value : null, num: s.deposits?.current ? s.deposits.num : null, color: COLORS[i] })),
    foot: `FairGambling wallet attribution${d.asOf ? `, read ${fmtDate(d.asOf)}` : ""} · KYC, withdrawals, terms and RTP on the page`,
  });
}
