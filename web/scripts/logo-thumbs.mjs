// Small WebP copies of every casino logo for on-page marks (shown at up to 88px,
// so 176px covers 2x screens). Originals stay where they are: share images and
// old URLs use them. Run after adding or changing a logo:
//   node scripts/logo-thumbs.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import sharp from "sharp";

const file = "data/logos.json";
const db = JSON.parse(readFileSync(file, "utf8"));
mkdirSync("public/assets/logos/sm", { recursive: true });
const thumbs = {};
let before = 0, after = 0;
for (const [slug, path] of Object.entries(db.logos)) {
  const src = `public${path}`;
  const out = `/assets/logos/sm/${slug}.webp`;
  try {
    const input = readFileSync(src);
    const buf = await sharp(input, { density: 300 }).resize(176, 176, { fit: "inside", withoutEnlargement: false }).webp({ quality: 86 }).toBuffer();
    writeFileSync(`public${out}`, buf);
    thumbs[slug] = out;
    before += input.length;
    after += buf.length;
  } catch (e) {
    console.warn(`skip ${slug}: ${e.message}`);
  }
}
db.thumbs = thumbs;
writeFileSync(file, JSON.stringify(db, null, 2) + "\n");
console.log(`${Object.keys(thumbs).length} thumbs, ${Math.round(before / 1024)} KB -> ${Math.round(after / 1024)} KB`);
