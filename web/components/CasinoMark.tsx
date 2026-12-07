/* eslint-disable @next/next/no-img-element */
import logos from "@/data/logos.json";

const MAP = (logos as { logos: Record<string, string> }).logos;
const LIGHT = new Set((logos as { lightBacking?: string[] }).lightBacking ?? []);
const THUMBS = (logos as { thumbs?: Record<string, string> }).thumbs ?? {};
export const casinoLogo = (slug: string): string | null => MAP[slug] ?? null;

/**
 * A casino's logo in a rounded tile, or its initials when we hold no logo.
 * Plain <img>: the marks are small static files, and this renders in client
 * components too.
 */
export function CasinoMark({ slug, name, mono, size = 40, className = "" }: { slug: string; name: string; mono?: string; size?: number; className?: string }) {
  // The small WebP copy when one exists (scripts/logo-thumbs.mjs); the original otherwise.
  const src = THUMBS[slug] ?? casinoLogo(slug);
  const box = { width: size, height: size };
  if (src) {
    // Dark marks on a transparent background get a light tile so they show on the dark page.
    const light = LIGHT.has(slug);
    return (
      <span style={light ? { ...box, padding: Math.round(size * 0.12) } : box} className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl border ${light ? "border-white/60 bg-[#E8EDF0]" : "border-border-strong bg-white/[0.03]"} ${className}`}>
        <img src={src} alt={`${name} logo`} width={size} height={size} loading="lazy" decoding="async" className={`h-full w-full ${light ? "object-contain" : "object-cover"}`} />
      </span>
    );
  }
  return (
    <span aria-hidden style={box} className={`ccs-num inline-flex shrink-0 items-center justify-center rounded-xl border border-border-strong bg-surface-raised text-xs font-semibold text-accent ${className}`}>
      {mono ?? name.slice(0, 2).toUpperCase()}
    </span>
  );
}
