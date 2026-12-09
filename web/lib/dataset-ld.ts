import { SITE_URL } from "./site";

/**
 * schema.org Dataset markup for the site's data pages, so they can appear in
 * Google Dataset Search. Every dataset credits its upstream source.
 */
export function datasetLd(o: { name: string; description: string; path: string; dateModified: string; keywords: string[]; measured: string[]; basedOn: string[] }) {
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: o.name,
    description: o.description,
    url: `${SITE_URL}${o.path}`,
    dateModified: o.dateModified,
    keywords: o.keywords,
    variableMeasured: o.measured,
    isBasedOn: o.basedOn,
    isAccessibleForFree: true,
    creator: { "@type": "Organization", name: "Crypto Casino Stats", url: SITE_URL },
  };
}
