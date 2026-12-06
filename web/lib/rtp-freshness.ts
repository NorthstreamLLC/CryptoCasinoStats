/** Date logic for individual RTP observations and mixed-age collections. */
export const RTP_REVIEW_DAYS = 31;
const DAY = 86400000;
export function rtpFreshness(readings: readonly { checkedAt: string }[], now = Date.now()) {
  const dates = readings.map(r => r.checkedAt).sort();
  const last = dates.at(-1) ?? "";
  const oldest = dates[0] ?? "";
  const valid = (date: string) => /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date && Date.parse(date) <= now;
  const historical = dates.filter(date => !valid(date) || Math.floor((now - Date.parse(date)) / DAY) > RTP_REVIEW_DAYS).length;
  const age = valid(oldest) ? Math.floor((now - Date.parse(oldest)) / DAY) : 0;
  const due = valid(oldest) ? new Date(Date.parse(oldest) + RTP_REVIEW_DAYS * DAY).toISOString().slice(0, 10) : "";
  return { last, oldest, age, due, overdue: historical > 0, historical, total: readings.length };
}
export function rtpComparison(value: number, studio: number | null) {
  if (studio == null) return "unknown";
  const difference = Math.round(value * 100) - Math.round(studio * 100);
  return difference === 0 ? "match" : difference < 0 ? "lower" : "higher";
}
