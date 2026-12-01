#!/usr/bin/env node
/**
 * Write a dated snapshot of every casino's FairGambling figures to
 * data/history/onchain/<date>.json. The weekly reports and the "change since
 * last reading" figures on casino pages are built from these snapshots.
 *
 *   node scripts/snapshot-onchain.mjs [data/onChainVolume.json] [YYYY-MM-DD]
 *
 * Each figure keeps its own as-of date: a figure the refresh held back keeps
 * its older date, so a report never presents an old number as this week's.
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const WEEKLY = process.argv.includes("--weekly");
const src = args[0] ?? join(here, "data", "onChainVolume.json");
const date = args[1] ?? new Date().toISOString().slice(0, 10);
const dir = join(here, "data", "history", "onchain");
// --weekly (the daily refresh): only save when the last snapshot is 6+ days old,
// so reports stay weekly while the figures themselves refresh every day.
if (WEEKLY) {
  let last = "";
  try {
    last = readdirSync(dir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().at(-1)?.slice(0, 10) ?? "";
  } catch {}
  const age = last ? (Date.parse(date) - Date.parse(last)) / 86400000 : Infinity;
  if (age < 6) {
    console.log(`no snapshot: last one ${last} is ${age} day(s) old`);
    process.exit(0);
  }
}
const parse = (v) => {
  const m = String(v).replace(/[, ]/g, "").match(/\$?([\d.]+)([KMB])?/i);
  return m ? parseFloat(m[1]) * ({ K: 1e3, M: 1e6, B: 1e9 }[(m[2] ?? "").toUpperCase()] ?? 1) : null;
};
const METRIC = { "30-day deposit volume": "deposits", "Hot wallet balance (all chains)": "wallet" };
const casinos = {};
for (const e of JSON.parse(readFileSync(src, "utf8"))) {
  for (const s of e.sources) {
    const k = METRIC[s.metric];
    if (s.source !== "FairGambling" || !k) continue;
    const num = parse(s.value);
    if (num == null) continue;
    // The note carries depositor counts ("56.7K unique depositors · 672.4K total deposits"); kept so they can be charted later.
    (casinos[e.operatorSlug] ??= {})[k] = { value: s.value, num, asOf: s.asOf, sourceUrl: s.sourceUrl, ...(s.note ? { note: s.note } : {}) };
  }
}
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, `${date}.json`), JSON.stringify({ date, source: "FairGambling", casinos }, null, 1) + "\n");
console.log(`snapshot ${date}: ${Object.keys(casinos).length} casinos`);
