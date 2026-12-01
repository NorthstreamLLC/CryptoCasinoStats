/**
 * The casinos with head-to-head pages, in the order their names appear in a
 * pair's URL and title (largest by FairGambling deposits first, roughly as
 * people search them: "stake vs roobet"). No imports, so next.config.ts can
 * read it to redirect the reversed order.
 */
export const COMPARE_SLUGS = ["stake", "roobet", "rainbet", "shuffle", "bc-game", "gamdom", "duel", "razed"] as const;

export type Pair = { a: string; b: string; slug: string };

export const pairSlug = (a: string, b: string) => `${a}-vs-${b}`;

export function allPairs(): Pair[] {
  const out: Pair[] = [];
  COMPARE_SLUGS.forEach((a, i) => COMPARE_SLUGS.slice(i + 1).forEach((b) => out.push({ a, b, slug: pairSlug(a, b) })));
  return out;
}

/** The canonical pair page for two casinos in either order, or null when one has no compare pages. */
export function pairFor(x: string, y: string): Pair | null {
  return allPairs().find((p) => (p.a === x && p.b === y) || (p.a === y && p.b === x)) ?? null;
}

export const comparePath = (p: Pair) => `/compare/${p.slug}/`;
