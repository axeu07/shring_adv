/**
 * Imports reviewed brochure photo crops + client logos into /public as optimised WebP.
 *
 *   node scripts/import-brochure-photos.mjs <crops_dir>
 *
 * Pipeline: python scripts/extract-brochures.py → node scripts/crop-brochure-photos.mjs
 *           → (review) → this script. Client originals in treks_pdf/ are never modified.
 */
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const crops = process.argv[2];
const ROOT = process.cwd();
const OUT = path.join(ROOT, "public", "images");

const K = "kedarkantha-trek-pdf", V = "valley-of-flowers-hemkund-sahib-trek", C = "chopta-chandrashila",
  A = "auli-chopta-rishikesh", B = "brahmatal-trek", D = "dayara-bhugyal-trek", H = "har-ki-dun-trek",
  P = "kauri-pass-trek", R = "rajasthan-trip";

/** destination (relative to /public/images) → source crop file stem */
const MAP = {
  // packages/<slug>/<n>.webp — "cover" is the card / hero image
  "packages/kedarkantha/cover": `${K}--p01-i0`,
  "packages/kedarkantha/1": `${K}--p03-i0`,
  "packages/kedarkantha/2": `${K}--p04-i0`,
  "packages/kedarkantha/3": `${K}--p05-i0`,
  "packages/kedarkantha/4": `${K}--p06-i0`,
  "packages/kedarkantha/5": `${K}--p07-i0`,

  "packages/valley-of-flowers-hemkund-sahib/cover": `${V}--p04-i0`,
  "packages/valley-of-flowers-hemkund-sahib/1": `${V}--p03-i0`,
  "packages/valley-of-flowers-hemkund-sahib/2": `${V}--p05-i0`,
  "packages/valley-of-flowers-hemkund-sahib/3": `${V}--p07-i0`,
  "packages/valley-of-flowers-hemkund-sahib/4": `${V}--p08-i0`,

  "packages/chopta-chandrashila/cover": `${C}--p01-i0`,
  "packages/chopta-chandrashila/1": `${C}--p02-i0-0`,
  "packages/chopta-chandrashila/2": `${C}--p02-i0-1`,
  "packages/chopta-chandrashila/3": `${C}--p02-i0-2`,
  "packages/chopta-chandrashila/4": `${C}--p02-i0-3`,

  "packages/auli-chopta-rishikesh/cover": `${A}--p03-i0`,
  "packages/auli-chopta-rishikesh/1": `${A}--p05-i0`,
  "packages/auli-chopta-rishikesh/2": `${A}--p06-i0`,
  "packages/auli-chopta-rishikesh/3": `${A}--p07-i0`,
  "packages/auli-chopta-rishikesh/4": `${A}--p08-i0`,
  "packages/auli-chopta-rishikesh/5": `${A}--p09-i0`,
  "packages/auli-chopta-rishikesh/6": `${A}--p04-i0`,
  "packages/auli-chopta-rishikesh/7": `${A}--p10-i0`,

  "packages/brahmatal/cover": `${B}--p01-i4`,
  "packages/brahmatal/1": `${B}--p01-i0`,
  "packages/brahmatal/2": `${B}--p01-i2`,
  "packages/brahmatal/3": `${B}--p01-i3`,
  "packages/brahmatal/4": `${B}--p01-i5`,
  "packages/brahmatal/5": `${B}--p01-i6`,

  "packages/dayara-bugyal/cover": `${D}--p06-i0`,
  "packages/dayara-bugyal/1": `${D}--p01-i0`,
  "packages/dayara-bugyal/2": `${D}--p04-i0`,
  "packages/dayara-bugyal/3": `${D}--p03-i0`,

  "packages/har-ki-dun/cover": `${H}--p01-i0`,
  "packages/har-ki-dun/1": `${H}--p03-i0`,
  "packages/har-ki-dun/2": `${H}--p05-i0`,
  "packages/har-ki-dun/3": `${H}--p06-i0`,
  "packages/har-ki-dun/4": `${H}--p04-i0`,
  "packages/har-ki-dun/5": `${H}--p09-i0`,

  "packages/kauri-pass/cover": `${P}--p06-i0`,
  "packages/kauri-pass/1": `${P}--p05-i0`,
  "packages/kauri-pass/2": `${P}--p07-i0`,
  "packages/kauri-pass/3": `${P}--p03-i0`,
  "packages/kauri-pass/4": `${P}--p04-i0`,

  "packages/rajasthan/cover": `${R}--p06-i0`,
  "packages/rajasthan/1": `${R}--p10-i0`,
  "packages/rajasthan/2": `${R}--p05-i0`,
  "packages/rajasthan/3": `${R}--p04-i0`,
  "packages/rajasthan/4": `${R}--p09-i0`,
  "packages/rajasthan/5": `${R}--p07-i0`,
  "packages/rajasthan/6": `${R}--p08-i0`,
  "packages/rajasthan/7": `${R}--p11-i0`,

  // site-wide authentic photography
  "site/panel-trekking": `${K}--p07-i0`,
  "site/panel-tours": `${R}--p05-i0`,
  "site/panel-groups": `${B}--p01-i5`,
  "site/final-campsite": `${B}--p01-i3`,
  "site/region-uttarakhand": `${H}--p01-i0`,
  "site/region-rajasthan": `${R}--p10-i0`,
  "site/community-1": `${C}--p02-i0-3`,
  "site/community-2": `${A}--p09-i0`,
  "site/community-3": `${V}--p05-i0`,
  "site/community-4": `${A}--p06-i0`,
  "site/community-5": `${K}--p06-i0`,
  "site/community-6": `${R}--p09-i0`,
  "site/community-7": `${C}--p02-i0-0`,
};

/** Extra fractional trims [left, top, right, bottom] — e.g. to remove brochure text that crept into a photo. */
const TRIM = { "packages/chopta-chandrashila/cover": [0.22, 0.1, 1, 1] };

for (const [dest, stem] of Object.entries(MAP)) {
  const src = path.join(crops, `${stem}.jpg`);
  const out = path.join(OUT, `${dest}.webp`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  let img = sharp(src);
  if (TRIM[dest]) {
    const m = await sharp(src).metadata();
    const [l, t, r, b] = TRIM[dest];
    img = img.extract({ left: Math.round(m.width * l), top: Math.round(m.height * t), width: Math.round(m.width * (r - l)), height: Math.round(m.height * (b - t)) });
  }
  const buf = await img.resize({ width: 2000, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
  fs.writeFileSync(out, buf.data); // buffer write avoids locks held by a running dev server
  console.log(dest, `${buf.info.width}x${buf.info.height}`);
}

// Client logos (treks_pdf/logo.PNG = wordmark, IMG_6821.PNG = circular badge)
const brand = path.join(OUT, "brand");
fs.mkdirSync(brand, { recursive: true });
await sharp(path.join(ROOT, "treks_pdf", "logo.PNG")).trim({ threshold: 1 }).resize({ width: 640 }).webp({ quality: 90, alphaQuality: 100 }).toFile(path.join(brand, "logo.webp"));
await sharp(path.join(ROOT, "treks_pdf", "logo.PNG")).trim({ threshold: 1 }).resize({ width: 640 }).png({ compressionLevel: 9 }).toFile(path.join(brand, "logo.png"));
// circular badge → transparent corners
const badge = await sharp(path.join(ROOT, "treks_pdf", "IMG_6821.PNG")).trim({ threshold: 12 }).resize(512, 512, { fit: "cover" }).toBuffer();
const circle = Buffer.from(`<svg width="512" height="512"><circle cx="256" cy="256" r="255" fill="#fff"/></svg>`);
const round = await sharp(badge).ensureAlpha().composite([{ input: circle, blend: "dest-in" }]).png().toBuffer();
await sharp(round).toFile(path.join(brand, "badge.png"));
await sharp(round).resize(180).png().toFile(path.join(ROOT, "src", "app", "apple-icon.png"));
await sharp(round).resize(512).png().toFile(path.join(ROOT, "src", "app", "icon.png"));
// Open Graph image: badge on brand orange field + authentic photo
const og = await sharp(path.join(OUT, "packages/har-ki-dun/cover.webp")).resize(1200, 630, { fit: "cover" }).modulate({ brightness: 0.7 }).toBuffer();
await sharp(og).composite([{ input: await sharp(round).resize(220).toBuffer(), left: 70, top: 70 }]).jpeg({ quality: 84 }).toFile(path.join(OUT, "brand", "og.jpg"));
console.log("brand assets done");
