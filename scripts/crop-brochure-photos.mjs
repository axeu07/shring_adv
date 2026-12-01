/**
 * Detects photographs inside flattened brochure pages and crops them out.
 *
 *   node scripts/crop-brochure-photos.mjs <extracted_images_dir> <out_dir> [manual.json]
 *
 * 1. "frame" mode — most brochure photos sit in a white polaroid / torn-paper frame:
 *    find large white components, then the dense non-white run of rows/cols inside them.
 * 2. "bg" mode — fallback for white-paper pages: pixels far from the page background colour.
 * 3. manual.json — explicit fractional boxes for full-bleed pages (covers, Rajasthan).
 * Crops are reviewed by eye before use (scripts/contact-sheet.mjs).
 */
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const [, , srcDir, outDir, manualPath] = process.argv;
fs.mkdirSync(outDir, { recursive: true });
const manual = manualPath ? JSON.parse(fs.readFileSync(manualPath, "utf8")) : {};
const W = 300;

function components(mask, w, h, minArea) {
  const seen = new Uint8Array(w * h);
  const out = [];
  for (let i = 0; i < w * h; i++) {
    if (!mask[i] || seen[i]) continue;
    const stack = [i]; seen[i] = 1;
    let n = 0, x0 = w, y0 = h, x1 = 0, y1 = 0;
    while (stack.length) {
      const k = stack.pop(); n++;
      const x = k % w, y = (k / w) | 0;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (const j of [k - 1, k + 1, k - w, k + w]) {
        if (j < 0 || j >= w * h || seen[j] || !mask[j]) continue;
        if (Math.abs((j % w) - x) > 1) continue;
        seen[j] = 1; stack.push(j);
      }
    }
    if ((x1 - x0) * (y1 - y0) >= minArea) out.push({ n, x0, y0, x1, y1 });
  }
  return out.sort((a, b) => (b.x1 - b.x0) * (b.y1 - b.y0) - (a.x1 - a.x0) * (a.y1 - a.y0));
}

/** Longest run of indices where pred(i) is true. */
function longestRun(len, pred) {
  let best = [0, -1], s = -1;
  for (let i = 0; i <= len; i++) {
    if (i < len && pred(i)) { if (s < 0) s = i; }
    else if (s >= 0) { if (i - 1 - s > best[1] - best[0]) best = [s, i - 1]; s = -1; }
  }
  return best;
}

function frameMode(data, H) {
  const white = new Uint8Array(W * H);
  for (let k = 0; k < W * H; k++) white[k] = data[k * 3] > 236 && data[k * 3 + 1] > 236 && data[k * 3 + 2] > 236 ? 1 : 0;
  for (const c of components(white, W, H, W * H * 0.12)) {
    // a frame should not be the whole page background
    if (c.x0 <= 1 && c.x1 >= W - 2 && c.y0 <= 1 && c.y1 >= H - 2) continue;
    const nonWhite = (x, y) => !white[y * W + x];
    const rows = longestRun(c.y1 - c.y0 + 1, (i) => {
      let n = 0; for (let x = c.x0; x <= c.x1; x++) n += nonWhite(x, c.y0 + i) ? 1 : 0;
      return n / (c.x1 - c.x0 + 1) > 0.7;
    });
    const ry0 = c.y0 + rows[0], ry1 = c.y0 + rows[1];
    if (ry1 - ry0 < H * 0.12) continue;
    const cols = longestRun(c.x1 - c.x0 + 1, (i) => {
      let n = 0; for (let y = ry0; y <= ry1; y++) n += nonWhite(c.x0 + i, y) ? 1 : 0;
      return n / (ry1 - ry0 + 1) > 0.85;
    });
    const rx0 = c.x0 + cols[0], rx1 = c.x0 + cols[1];
    if (rx1 - rx0 < W * 0.4) continue;
    return { x0: rx0, y0: ry0, x1: rx1, y1: ry1 };
  }
  return null;
}

function bgMode(data, H) {
  const border = [];
  for (let x = 0; x < W; x++) for (const y of [2, H - 3]) border.push(y * W + x);
  for (let y = 0; y < H; y++) for (const x of [2, W - 3]) border.push(y * W + x);
  const med = (c) => border.map((k) => data[k * 3 + c]).sort((a, b) => a - b)[border.length >> 1];
  const bg = [med(0), med(1), med(2)];
  const spread = border.reduce((s, k) => s + Math.abs(data[k * 3] - bg[0]) + Math.abs(data[k * 3 + 1] - bg[1]) + Math.abs(data[k * 3 + 2] - bg[2]), 0) / border.length;
  if (spread > 40) return null;
  const diff = new Uint8Array(W * H);
  for (let k = 0; k < W * H; k++) {
    const d = Math.abs(data[k * 3] - bg[0]) + Math.abs(data[k * 3 + 1] - bg[1]) + Math.abs(data[k * 3 + 2] - bg[2]);
    const wht = data[k * 3] > 240 && data[k * 3 + 1] > 240 && data[k * 3 + 2] > 240;
    diff[k] = d > 60 && !wht ? 1 : 0;
  }
  const r = 4, mask = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let s = 0, n = 0;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
      s += diff[yy * W + xx]; n++;
    }
    mask[y * W + x] = s / n > 0.72 ? 1 : 0;
  }
  const c = components(mask, W, H, W * H * 0.08)[0];
  if (!c || c.n / ((c.x1 - c.x0) * (c.y1 - c.y0)) < 0.75) return null;
  return c;
}

for (const slug of fs.readdirSync(srcDir)) {
  const dir = path.join(srcDir, slug);
  if (!fs.statSync(dir).isDirectory()) continue;
  for (const f of fs.readdirSync(dir).sort()) {
    const file = path.join(dir, f);
    const id = `${slug}/${f}`;
    const meta = await sharp(file).metadata();
    const H = Math.round((W * meta.height) / meta.width);
    const s = meta.width / W;
    const boxes = [];
    if (manual[id]) {
      for (const [fx0, fy0, fx1, fy1] of manual[id]) boxes.push({ x0: fx0 * W, y0: fy0 * H, x1: fx1 * W, y1: fy1 * H, inset: 0 });
    } else {
      const { data } = await sharp(file).resize(W, H, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      const b = frameMode(data, H) ?? bgMode(data, H);
      if (b) boxes.push({ ...b, inset: 0.025 });
    }
    if (!boxes.length) { console.log(id, "—"); continue; }
    for (const [i, b] of boxes.entries()) {
      const bw = b.x1 - b.x0, bh = b.y1 - b.y0;
      const left = Math.max(0, Math.round((b.x0 + bw * b.inset) * s));
      const top = Math.max(0, Math.round((b.y0 + bh * b.inset) * s));
      const width = Math.min(meta.width - left, Math.round(bw * (1 - 2 * b.inset) * s));
      const height = Math.min(meta.height - top, Math.round(bh * (1 - 2 * b.inset) * s));
      const out = path.join(outDir, `${slug}--${f.replace(/\.\w+$/, "")}${boxes.length > 1 ? `-${i}` : ""}.jpg`);
      await sharp(file).extract({ left, top, width, height }).jpeg({ quality: 92 }).toFile(out);
      console.log(id, `${width}x${height}`);
    }
  }
}
