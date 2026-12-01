/* eslint-disable @next/next/no-img-element */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { casinoLogo } from "@/components/CasinoMark";
import logos from "@/data/logos.json";

const LIGHT = new Set((logos as { lightBacking?: string[] }).lightBacking ?? []);

/**
 * Share cards (Open Graph / Twitter) drawn from the same figures as the page.
 * Logos are read from public/ and inlined; formats the renderer can't draw
 * (webp) fall back to the casino's initials.
 */
export const OG_SIZE = { width: 1200, height: 630 };

const MIME: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", svg: "image/svg+xml" };

function logoSrc(slug: string): string | null {
  const p = casinoLogo(slug);
  const ext = p?.split(".").pop()?.toLowerCase() ?? "";
  if (!p || !MIME[ext]) return null;
  try {
    return `data:${MIME[ext]};base64,${readFileSync(join(process.cwd(), "public", p)).toString("base64")}`;
  } catch {
    return null;
  }
}

export interface OgRow {
  slug: string;
  name: string;
  value: string | null;
  num: number | null;
  color: string;
}

function Mark({ slug, name, size }: { slug: string; name: string; size: number }) {
  const src = logoSrc(slug);
  return src ? (
    <img src={src} width={size} height={size} style={{ borderRadius: size * 0.22, objectFit: "contain", background: LIGHT.has(slug) ? "#E8EDF0" : "#12181c" }} alt="" />
  ) : (
    <div style={{ width: size, height: size, borderRadius: size * 0.22, background: "#1a2228", color: "#e8edf0", display: "flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.36, fontWeight: 700 }}>
      {name.slice(0, 2).toUpperCase()}
    </div>
  );
}

export function ogCard({ eyebrow, title, rows, metric, foot }: { eyebrow: string; title: string; rows: OgRow[]; metric: string; foot: string }) {
  const max = Math.max(1, ...rows.map((r) => r.num ?? 0));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#07090b", color: "#e8edf0", padding: "56px 64px", fontFamily: "Geist" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", fontSize: 24, letterSpacing: 2, color: "#5be495", textTransform: "uppercase" }}>{eyebrow}</div>
          <div style={{ display: "flex", fontSize: 24, color: "#93a3ac" }}>cryptocasinostats.com</div>
        </div>
        <div style={{ display: "flex", fontSize: title.length > 24 ? 64 : 80, fontWeight: 700, marginTop: 24, letterSpacing: -2, lineHeight: 1.05 }}>{title}</div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: "auto", gap: 22 }}>
          <div style={{ display: "flex", fontSize: 22, color: "#7b8a93" }}>{metric}</div>
          {rows.map((r) => (
            <div key={r.slug} style={{ display: "flex", alignItems: "center", gap: 24 }}>
              <Mark slug={r.slug} name={r.name} size={64} />
              <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 30 }}>
                  <span style={{ fontWeight: 600 }}>{r.name}</span>
                  <span style={{ fontWeight: 700 }}>{r.value ?? "Not tracked"}</span>
                </div>
                <div style={{ display: "flex", height: 14, borderRadius: 7, background: "#12181c" }}>
                  <div style={{ display: "flex", height: 14, borderRadius: 7, background: r.color, width: `${r.num ? Math.max(2, (r.num / max) * 100) : 0}%` }} />
                </div>
              </div>
            </div>
          ))}
          <div style={{ display: "flex", fontSize: 20, color: "#7b8a93", marginTop: 6 }}>{foot}</div>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
