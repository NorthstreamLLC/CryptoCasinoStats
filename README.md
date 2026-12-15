# Crypto Casino Stats

cryptocasinostats.com, rebuilt from WordPress as a Next.js 16 site on Vercel, on the same stack and conventions as CryptoSlotGuide. The app is in `web/` (set the Vercel project's **Root Directory** to `web`).

Read `web/AGENTS.md` first: this Next.js has breaking changes; the docs are in `web/node_modules/next/dist/docs/`.

## Rules for content
- Only publish a figure with a stated, checkable source and a date (on-chain trackers, the casino's own pages, studio-published slot data). No RTP above 100% is ever shown as an RTP.
- Never describe a casino as unlicensed, rigged or a scam: state what the data shows and cite it.
- Every URL from the old site keeps its exact path with the trailing slash (`trailingSlash: true`), plus `/feed/`, `/comments/feed/` and the Yoast sitemap filenames.

## Data
Shared with CryptoSlotGuide (read-only copy; refresh with `npm run sync:data -- /path/to/cryptoslotguide`):
`onChainVolume.json` (FairGambling/Tanzanite on-chain figures), `casinoSpecSheets.json`, `rtpWatch.json` (casino RTP readings), `gameCatalogue.json`, `ops.json` (partner links via `/go/<slug>/`), geo and legal tables used by `lib/partner-fit.ts` and `components/geo/GeoRanked.tsx`.

This site's own content: `data/ccs/casinoPages.json` (Stake, Roobet, Razed page copy) and `data/ccs/posts.json` (articles carried over from WordPress). Images from WordPress are served at their original paths under `public/wp-content/uploads/`.

## Commands (in `web/`)
- `npm run dev`, `npm run build`
- `npm run import:onchain -- file.csv`, `npm run import:rtp -- file.csv`
- `../scripts/ship.sh --check` runs the type check and full build; without `--check` it pushes to main (only after the owner has approved).

### RTP reading imports

Start with `web/data/rtp-readings-template.csv`. Each reading must identify the slot and operator, the observed and published RTP, who checked it, the date, and one of these source types: `in_client_paytable`, `operator_game_page`, `operator_support`, or `reader_report`. Include a full `source_url` whenever the evidence is on a public page.

Public operator-page readings may be refreshed only when the current page visibly states the figure. In-client readings require a fresh paytable check from an account with access; do not advance their dates from an old screenshot or from a third-party summary. The importer validates the entire CSV before replacing any existing slot/operator pair.

## Live figures in articles
Article HTML in `web/data/ccs/posts.json` can include tokens that are filled from the current data at build time (the daily data commit rebuilds the site, so they never go stale). Defined in `web/lib/live-tokens.ts`:

| Token | Gives |
|---|---|
| `{{run.date}}` | date of the latest on-chain reading, e.g. "30 November 2026" |
| `{{deposits.casinos}}`, `{{deposits.total}}` | casinos in the current ranking, and their summed 30-day deposits ("$3.93 billion") |
| `{{deposits.table:5}}` | table of the top N casinos by 30-day deposits, with a dated source note |
| `{{wallet.casinos}}`, `{{wallet.total}}`, `{{wallet.top:5}}` | the same for hot-wallet balances; `top` is a sentence list ("Stake at $86.7 million, …") |
| `{{report.link}}` | link to the latest weekly report |
| `{{rtp.count}}`, `{{rtp.casinos}}`, `{{rtp.last}}`, `{{rtp.state}}`, `{{rtp.note}}` | casino RTP readings: count, casinos (in words), last read date, "historical " when overdue, and a sentence on review status |

Write any figure that comes from the data as a token rather than typing the number.
