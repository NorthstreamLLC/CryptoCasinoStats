import { rtpFreshness } from "@/lib/rtp-freshness";
import { rtpStatus } from "@/lib/slots";
import { fmtDate } from "@/lib/site";

/** "Read 18 Sept · historical, re-check overdue" (amber) or "Read X · next check by Y". */
export function RtpStatusBadge({ className = "", readings }: { className?: string; readings?: readonly { checkedAt: string }[] }) {
  const s = readings ? rtpFreshness(readings) : rtpStatus();
  if (!s.last) return null;
  return s.overdue ? (
    <span className={`inline-flex items-center gap-1.5 rounded-full border border-warning/40 bg-warning/10 px-2.5 py-1 text-xs font-semibold text-warning ${className}`}>
      {s.historical}/{s.total} historical · re-check overdue · latest read {fmtDate(s.last)}
    </span>
  ) : (
    <span className={`inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs text-text-dim ${className}`}>
      Read {fmtDate(s.last)} · next check by {fmtDate(s.due)}
    </span>
  );
}
