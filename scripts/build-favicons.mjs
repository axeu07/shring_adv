/**
 * Favicon pipeline for Shring Adventures.
 *
 *   node scripts/build-favicons.mjs
 *
 * Source: the square brand badge (public/images/brand/badge.png). The wide wordmark
 * (logo.png, 640×297) is unreadable once squeezed into a 48px square, so the badge is
 * the brand mark used for every favicon size.
 *
 * Outputs (Next.js App Router file conventions, auto-linked in <head>):
 *   src/app/favicon.ico   16/32/48 px, PNG-compressed frames  → /favicon.ico (stable URL)
 *   src/app/icon.png      48×48  → <link rel="icon" sizes="48x48">  (Google: multiple of 48px)
 *   src/app/icon1.png     192×192 → high-DPI tabs, Android, Google's "larger than 48px" advice
 * src/app/apple-icon.png (180×180) already exists and is left untouched.
 */
import sharp from "sharp";
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "..");
const SRC = path.join(ROOT, "public", "images", "brand", "badge.png");
const APP = path.join(ROOT, "src", "app");

const png = (size) => {
  const img = sharp(SRC).resize(size, size, {
    fit: "contain",
    background: { r: 0, g: 0, b: 0, alpha: 0 },
    kernel: "lanczos3",
  });
  // a light unsharp mask keeps the lettering crisp after heavy downscaling
  if (size <= 48) img.sharpen({ sigma: 0.5 });
  return img.png({ compressionLevel: 9 }).toBuffer();
};

/** Minimal ICO container with PNG-encoded frames (supported by every current browser). */
function ico(frames) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(frames.length, 4);
  const entries = [];
  let offset = 6 + 16 * frames.length;
  for (const { size, data } of frames) {
    const e = Buffer.alloc(16);
    e.writeUInt8(size >= 256 ? 0 : size, 0); // width
    e.writeUInt8(size >= 256 ? 0 : size, 1); // height
    e.writeUInt8(0, 2); // palette colours
    e.writeUInt8(0, 3); // reserved
    e.writeUInt16LE(1, 4); // colour planes
    e.writeUInt16LE(32, 6); // bits per pixel
    e.writeUInt32LE(data.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += data.length;
    entries.push(e);
  }
  return Buffer.concat([header, ...entries, ...frames.map((f) => f.data)]);
}

// Largest frame first: Next.js reads the first frame to fill the <link sizes> attribute.
const icoSizes = [48, 32, 16];
const frames = await Promise.all(icoSizes.map(async (size) => ({ size, data: await png(size) })));

const outputs = {
  "favicon.ico": ico(frames),
  "icon.png": frames[0].data, // 48×48
  "icon1.png": await png(192),
};

for (const [name, buf] of Object.entries(outputs)) {
  await fs.writeFile(path.join(APP, name), buf);
  console.log(`src/app/${name}  ${buf.length} B`);
}
