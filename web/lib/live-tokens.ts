import { leaderboards } from "./home-data";
import { rtpStatus, allReadings } from "./slots";
import { reportDates } from "./history";

/**
 * Live figures inside article text. Articles (data/ccs/posts.json) can hold
 * tokens like {{deposits.total}} or {{deposits.table:5}}; they are filled from
 * the current data at build time, and the daily data commit rebuilds the site,
 * so the numbers in an article never drift from the rest of the site.
 *
 * Totals use the same rule as everywhere else: only FairGambling figures read
 * in the current window (see lib/volume.ts), ranked and summed together.
 */
const longDate = (iso: string) =>
  iso ? new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : "";
const dayMonth = (iso: string) => (iso ? new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" }) : "");
const longMoney = (n: number) => (n >= 1e9 ? `$${(n / 1e9).toFixed(2)} billion` : n >= 1e6 ? `$${(n / 1e6).toFixed(1)} million` : `$${Math.round(n).toLocaleString("en-US")}`);
const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const count = (n: number) => (n <= 10 ? WORDS[n] : String(n));
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

function values() {
  const lb = leaderboards(100);
  const rtp = rtpStatus();
  const readings = allReadings();
  const report = reportDates()[0] ?? "";
  const sum = (xs: { num: number }[]) => xs.reduce((a, b) => a + b.num, 0);
  const fn: Record<string, (arg?: string) => string> = {
    "run.date": () => longDate(lb.asOf),
    "deposits.casinos": () => String(lb.deposits.length),
    "deposits.total": () => longMoney(sum(lb.deposits)),
    "deposits.table": (arg) => {
      const n = Number(arg) || 5;
      const rows = lb.deposits
        .slice(0, n)
        .map((r) => `<tr><td><a href='${r.path}'>${esc(r.name)}</a></td><td>${esc(r.value)}</td></tr>`)
        .join("");
      return `<table><thead><tr><th>Casino</th><th>30-day deposits</th></tr></thead><tbody>${rows}</tbody></table><p class="ccs-table-note">FairGambling figures, each read ${esc(dayMonth(lb.asOf))}. Updated daily; <a href='/casinos/#volume'>full leaderboard</a>.</p>`;
    },
    "wallet.casinos": () => String(lb.wallet.length),
    "wallet.total": () => longMoney(sum(lb.wallet)),
    "wallet.top": (arg) => list(lb.wallet.slice(0, Number(arg) || 5).map((r) => `${esc(r.name)} at ${longMoney(r.num)}`)),
    "report.link": () => (report ? `<a href='/reports/${report}/'>${esc(dayMonth(report))} crypto casino deposits report</a>` : `<a href='/reports/'>weekly crypto casino deposits reports</a>`),
    "rtp.count": () => String(readings.length),
    "rtp.casinos": () => count(new Set(readings.map((r) => r.operatorSlug)).size),
    "rtp.last": () => longDate(rtp.last),
    // "historical" only when every reading is; a mixed set is described by rtp.note.
    "rtp.state": () => (rtp.overdue && rtp.historical === rtp.total ? "historical " : ""),
    "rtp.note": () =>
      rtp.overdue
        ? "Older observations remain historical where their monthly re-check is overdue. Each reading retains its own date."
        : `Those readings are within the monthly re-check window; the next check is due by ${esc(longDate(rtp.due))}.`,
  };
  return fn;
}

/** Replace {{token}} and {{token:arg}} in article HTML with current figures. Unknown tokens are left visible so they get noticed. */
export function renderLive(html: string): string {
  if (!html.includes("{{")) return html;
  const fn = values();
  return html.replace(/\{\{([a-z.]+)(?::([^}]+))?\}\}/g, (m, key: string, arg?: string) => (fn[key] ? fn[key](arg) : m));
}
