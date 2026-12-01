import Link from "next/link";
import { CasinoMark } from "@/components/CasinoMark";
import { Block } from "@/components/profile/Block";
import { kycByTier, kycCounts, kycTierDescription, KYC_TIER_LABEL, KYC_TIER_ORDER } from "@/lib/kyc";
import { getCasino, casinoPath } from "@/lib/casinos";
import { getSpecFact } from "@/lib/spec-sheet";
import { fmtDate, pageMeta, SITE_URL } from "@/lib/site";

const total = () => Object.values(kycCounts()).reduce((a, b) => a + b, 0);

export const metadata = pageMeta(
  "Crypto Casino KYC: What Each Casino's Terms Say",
  `When do crypto casinos ask for ID? ${total()} casinos grouped by what their own terms say about KYC: never, only if asked, at a published trigger, or required. Each with the casino's wording and source.`,
  "/crypto-casino-kyc/",
);

export default function KycPage() {
  const groups = kycByTier();
  const counts = kycCounts();
  const n = total();
  const dates = groups.flatMap((g) => g.rows.map((r) => getSpecFact(r.slug, "Compliance", "KYC policy")?.asOf)).filter((x): x is string => !!x).sort();
  const latest = dates.at(-1);

  const ld = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    url: `${SITE_URL}/crypto-casino-kyc/`,
    name: "Crypto casino KYC: what each casino's terms say",
    isPartOf: { "@id": `${SITE_URL}/#website` },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <section className="ccs-hero relative overflow-hidden border-b border-border">
        <div aria-hidden className="ccs-grid absolute inset-0" />
        <div aria-hidden className="ccs-glow absolute left-1/2 top-[55%] h-[420px] w-[760px] -translate-x-1/2 -translate-y-1/2" />
        <div className="relative mx-auto max-w-6xl px-4 pb-12 pt-12 sm:pb-16 sm:pt-16">
          <p className="ccs-eyebrow inline-flex items-center gap-2">
            <span className="ccs-pulse" aria-hidden /> KYC guide{latest ? ` · terms read up to ${fmtDate(latest)}` : ""}
          </p>
          <h1 className="ccs-display mt-5 max-w-4xl text-[2.5rem] leading-[1.03] sm:text-6xl">When do crypto casinos ask for ID?</h1>
          <p className="mt-5 max-w-2xl text-lg text-text-secondary">
            Almost every crypto casino has a verification page, and at a glance they read the same. They are not. We read the KYC terms of {n} casinos and grouped them by what each one actually says, with its own wording and a link to the page it is on.
          </p>
          <ul className="mt-9 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {KYC_TIER_ORDER.filter((t) => counts[t] > 0).map((t) => (
              <li key={t}>
                <a href={`#${t}`} className="ccs-card ccs-lift block h-full p-4">
                  <span className="ccs-num block text-3xl font-semibold text-text-primary">{counts[t]}</span>
                  <span className="mt-1 block text-sm font-medium text-text-secondary">{KYC_TIER_LABEL[t]}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-b border-border bg-section">
        <div className="mx-auto max-w-6xl px-4 py-8">
          <p className="max-w-3xl text-sm leading-relaxed text-text-secondary">
            <strong className="text-text-primary">How to read this.</strong> This is what each casino publishes, not a promise about what happens to your account. Casinos that do not verify routinely almost all keep the right to ask for documents at withdrawal or on review, and terms change. Whether you may play at all depends on where you live: check your local law and the casino&apos;s list of restricted countries first. If a casino asks you to verify, do it inside your own account only.
          </p>
        </div>
      </section>

      {groups.map((g, i) => (
        <Block key={g.tier} id={g.tier} eyebrow={`${g.rows.length} ${g.rows.length === 1 ? "casino" : "casinos"}`} title={KYC_TIER_LABEL[g.tier]} lede={kycTierDescription(g.tier)} tint={i % 2 === 1}>
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {g.rows.map((r) => {
              const o = getCasino(r.slug);
              const f = getSpecFact(r.slug, "Compliance", "KYC policy");
              return (
                <li key={r.slug} className="ccs-card flex min-w-0 flex-col p-5">
                  <div className="flex items-center gap-3">
                    <CasinoMark slug={r.slug} name={r.name} mono={o?.mono} size={40} className="rounded-xl" />
                    <Link href={casinoPath(r.slug)} className="min-w-0 truncate text-lg font-semibold text-text-primary hover:text-accent">
                      {r.name}
                    </Link>
                  </div>
                  <p className={`mt-3 text-sm font-medium leading-relaxed ${g.tier === "conflicting" ? "text-warning" : "text-text-primary"}`}>{r.why}</p>
                  {r.policy && (
                    <blockquote className="mt-3 border-l-2 border-border-strong pl-3 text-sm leading-relaxed text-text-muted">
                      {r.policy.length > 280 ? `${r.policy.slice(0, 279).replace(/[\s,;-]+\S*$/, "")}…` : r.policy}
                    </blockquote>
                  )}
                  <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-4 text-xs">
                    {r.sourceUrl && (
                      <a href={r.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" className="text-text-dim hover:text-accent">
                        {r.name}&apos;s terms ↗{f?.asOf ? ` · read ${fmtDate(f.asOf)}` : ""}
                      </a>
                    )}
                    <Link href={casinoPath(r.slug)} className="text-accent hover:underline">Full stats →</Link>
                  </div>
                </li>
              );
            })}
          </ul>
        </Block>
      ))}

      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-section p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-text-secondary">The groups are our reading of each casino&apos;s own pages; the wording and link are theirs. Spotted a change?</p>
          <div className="flex gap-4 text-sm font-semibold">
            <Link href="/crypto-casino-withdrawal-times/" className="text-accent hover:underline">Withdrawal times →</Link>
            <Link href="/methodology/" className="text-text-secondary hover:text-text-primary">Methodology →</Link>
            <Link href="/casinos/" className="text-text-secondary hover:text-text-primary">All casinos</Link>
          </div>
        </div>
      </section>
    </>
  );
}
