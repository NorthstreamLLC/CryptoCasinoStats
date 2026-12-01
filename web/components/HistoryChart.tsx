"use client";

import { useEffect, useRef, useState } from "react";

export interface ChartSeries {
  key: string;
  name: string;
  color: string;
  points: { date: string; num: number; value: string }[];
}

const DAY = 86400000;
const t = (d: string) => new Date(`${d}T00:00:00Z`).getTime();
const short = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const money = (n: number) => (n >= 1e9 ? `$${+(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `$${+(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `$${+(n / 1e3).toFixed(1)}K` : `$${n}`);

/** A round step so four gridlines cover the largest value. */
function niceStep(v: number) {
  const raw = v / 4;
  const p = 10 ** Math.floor(Math.log10(raw));
  for (const m of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 8, 10]) if (m * p >= raw) return m * p;
  return 10 * p;
}

/**
 * A line chart of figures over time on one money axis that starts at zero.
 * Points sit at each figure's own as-of date, so gaps between readings show as
 * distance, not as evenly spaced steps. Hover or tap shows the values at the
 * nearest date; the same numbers are in a table for screen readers.
 */
export function HistoryChart({ series, caption, height = 260 }: { series: ChartSeries[]; caption: string; height?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(640);
  const [hover, setHover] = useState<string | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const live = series.filter((s) => s.points.length);
  const dates = [...new Set(live.flatMap((s) => s.points.map((p) => p.date)))].sort();
  if (!dates.length) return null;

  const multi = live.length > 1;
  const pad = { l: 52, r: multi ? 84 : 20, t: 16, b: 30 };
  const iw = w - pad.l - pad.r;
  const ih = height - pad.t - pad.b;
  const t0 = t(dates[0]);
  const t1 = Math.max(t(dates.at(-1)!), t0 + DAY);
  const step = niceStep(Math.max(...live.flatMap((s) => s.points.map((p) => p.num))) * 1.02);
  const max = step * 4;
  const x = (d: string) => pad.l + (dates.length === 1 ? iw / 2 : ((t(d) - t0) / (t1 - t0)) * iw);
  const y = (n: number) => pad.t + ih - (n / max) * ih;
  const ticks = [0, 1, 2, 3, 4].map((i) => i * step);

  // Date labels: first and last always, the rest only where there is room.
  const xLabels: string[] = [];
  for (const d of dates) if (!xLabels.length || x(d) - x(xLabels.at(-1)!) >= 64) xLabels.push(d);
  if (xLabels.at(-1) !== dates.at(-1)) {
    if (xLabels.length > 1 && x(dates.at(-1)!) - x(xLabels.at(-1)!) < 64) xLabels.pop();
    xLabels.push(dates.at(-1)!);
  }

  const nearest = (px: number) => dates.reduce((best, d) => (Math.abs(x(d) - px) < Math.abs(x(best) - px) ? d : best), dates[0]);
  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setHover(nearest(e.clientX - r.left + pad.l - 12));
  };

  // Direct labels at each line's end, nudged apart so they never overlap.
  const ends = live.map((s) => ({ s, y: y(s.points.at(-1)!.num) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 16) ends[i].y = ends[i - 1].y + 16;

  const tipX = hover ? x(hover) : 0;
  const tipLeft = tipX > w / 2;

  return (
    <figure className="min-w-0">
      {multi && (
        <div className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-text-secondary" aria-hidden>
          {live.map((s) => (
            <span key={s.key} className="inline-flex items-center gap-2">
              <span className="inline-block h-[3px] w-5 rounded-full" style={{ background: s.color }} />
              {s.name}
            </span>
          ))}
        </div>
      )}
      <div ref={box} className="relative w-full" style={{ height }} aria-hidden>
        <svg width={w} height={height} className="block overflow-visible">
          {ticks.map((v) => (
            <g key={v}>
              <line x1={pad.l} x2={w - pad.r} y1={y(v)} y2={y(v)} stroke="var(--color-row-divider)" strokeWidth={1} />
              <text x={pad.l - 8} y={y(v)} dy="0.32em" textAnchor="end" fontSize={11} fill="var(--color-text-dim)" className="ccs-num">
                {money(v)}
              </text>
            </g>
          ))}
          {xLabels.map((d, i) => (
            <text key={d} x={x(d)} y={height - 8} textAnchor={dates.length === 1 ? "middle" : i === 0 ? "start" : i === xLabels.length - 1 ? "end" : "middle"} fontSize={11} fill="var(--color-text-dim)">
              {short(d)}
            </text>
          ))}
          {hover && <line x1={tipX} x2={tipX} y1={pad.t} y2={pad.t + ih} stroke="var(--color-border-strong-2)" strokeWidth={1} />}
          {live.map((s) => (
            <g key={s.key}>
              <polyline points={s.points.map((p) => `${x(p.date)},${y(p.num)}`).join(" ")} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
              {s.points.map((p) => (
                <circle key={p.date} cx={x(p.date)} cy={y(p.num)} r={hover === p.date ? 5.5 : 4} fill={s.color} stroke="var(--color-surface)" strokeWidth={2} />
              ))}
            </g>
          ))}
          {multi &&
            ends.map(({ s, y: ly }) => (
              <text key={s.key} x={x(s.points.at(-1)!.date) + 10} y={ly} dy="0.32em" fontSize={12} fontWeight={600} fill="var(--color-text-secondary)">
                {s.name}
              </text>
            ))}
          <rect x={pad.l - 12} y={0} width={iw + 24} height={height} fill="transparent" onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setHover(null)} style={{ touchAction: "pan-y" }} />
        </svg>
        {hover && (
          <div
            className="pointer-events-none absolute top-2 z-10 min-w-[150px] rounded-xl border border-border-strong bg-surface-raised px-3 py-2 text-xs shadow-lg"
            style={tipLeft ? { right: w - tipX + 10 } : { left: tipX + 10 }}
          >
            <div className="mb-1 font-semibold text-text-primary">{short(hover)}</div>
            {live.map((s) => {
              const p = s.points.find((q) => q.date === hover);
              return (
                <div key={s.key} className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 text-text-muted">
                    <span className="inline-block h-2 w-2 rounded-full" style={{ background: s.color }} />
                    {s.name}
                  </span>
                  <span className="ccs-num font-semibold text-text-primary">{p ? p.value : "no reading"}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <figcaption className="mt-2 text-xs leading-relaxed text-text-dim">{caption}</figcaption>
      <div className="sr-only">
        <table>
          <caption>{caption}</caption>
          <thead>
            <tr>
              <th scope="col">Date</th>
              {live.map((s) => (
                <th key={s.key} scope="col">{s.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {dates.map((d) => (
              <tr key={d}>
                <th scope="row">{short(d)}</th>
                {live.map((s) => (
                  <td key={s.key}>{s.points.find((p) => p.date === d)?.value ?? "no reading"}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
