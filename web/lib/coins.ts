import coinDefs from "@/data/coinDefs.json";
import { allCasinos, casinoPath } from "./casinos";
import { getSpecFact } from "./spec-sheet";
import { volumeFor, isCurrent } from "./volume";
import { kycTierOf, KYC_TIER_LABEL } from "./kyc";
import { payoutText } from "./payout";
import { hasLink } from "./outbound";

/**
 * Casinos by coin. A casino is listed for a coin only when its own page,
 * cited in the spec sheet ("Coins & deposit limits" › "Coins accepted"),
 * names the coin. A casino missing from a list has not been shown NOT to
 * accept it: its cited list may simply be shorter.
 */

export interface CoinDef {
  ticker: string;
  tint: string;
  name: string;
  note: string;
  blockTime: string;
  finality: string;
  feeModel: string;
  facts: { label: string; text: string; url: string }[];
}

export const COINS = coinDefs as CoinDef[];
export const coinPath = (ticker: string) => `/coins/${ticker.toLowerCase()}/`;
export const getCoin = (slug: string) => COINS.find((c) => c.ticker.toLowerCase() === slug) ?? null;

/** Casinos with a sourced coin list. */
function cited() {
  return allCasinos()
    .map((o) => {
      const f = getSpecFact(o.slug, "Coins & deposit limits", "Coins accepted");
      return f?.sourceUrl && f.chips?.length ? { o, chips: f.chips.map((c) => c.toUpperCase()), sourceUrl: f.sourceUrl, asOf: f.asOf ?? null } : null;
    })
    .filter((x): x is NonNullable<typeof x> => !!x);
}

export const citedCount = () => cited().length;

export function casinosFor(ticker: string) {
  const t = ticker.toUpperCase();
  return cited()
    .filter((c) => c.chips.includes(t))
    .map(({ o, chips, sourceUrl, asOf }) => {
      const d = volumeFor(o.slug)?.deposits.find((x) => x.source === "FairGambling");
      const dep = d && Number.isFinite(d.num) && isCurrent(d.asOf) ? d : null;
      const tier = kycTierOf(o.slug);
      return {
        slug: o.slug,
        name: o.name,
        mono: o.mono,
        path: casinoPath(o.slug),
        link: hasLink(o.slug),
        deposits: dep,
        kyc: tier ? KYC_TIER_LABEL[tier] : "Not classified",
        withdrawal: payoutText(o),
        coinCount: chips.length,
        sourceUrl,
        asOf,
      };
    })
    .sort((a, b) => (b.deposits?.num ?? -1) - (a.deposits?.num ?? -1) || a.name.localeCompare(b.name));
}
