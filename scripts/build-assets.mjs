/**
 * Asset pipeline for Shring Adventures.
 *
 *   node scripts/build-assets.mjs            # everything
 *   node scripts/build-assets.mjs photos     # only photos
 *   node scripts/build-assets.mjs hero|clouds|terrain
 *
 * - Photos: PLACEHOLDER Unsplash images (Unsplash licence) → optimised WebP in /public/images.
 *   Replace with client photography by dropping files with the same names into /public/images.
 * - Hero: builds independent 2.5D layers (sky/mountains, transparent foreground ridge).
 * - Clouds: procedurally generated, horizontally tileable cloud/fog textures.
 * - Terrain: real elevation (AWS Open Data "Terrain Tiles", terrarium encoding) for the 3D explorer,
 *   plus a shaded-relief image used as the lightweight 2D fallback.
 */
import sharp from "sharp";
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "..");
const IMG = path.join(ROOT, "public", "images");
const TERRAIN = path.join(ROOT, "public", "terrain");
const CACHE = path.join(ROOT, ".asset-cache");

const unsplash = (id, w) => `https://images.unsplash.com/photo-${id}?w=${w}&q=85&fm=jpg`;

/** name → Unsplash photo id. All are placeholders until client photos are supplied. */
export const PHOTOS = {





  "placeholder/kashmir": "1595815771614-ade9d652a65d",


  "placeholder/himachal": "1520962922320-2038eebab146",












};

async function fetchBuf(url, cacheName) {
  await fs.mkdir(CACHE, { recursive: true });
  const cached = path.join(CACHE, cacheName);
  try { return await fs.readFile(cached); } catch {}
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await fs.writeFile(cached, buf);
  return buf;
}

async function photos() {
  await fs.mkdir(IMG, { recursive: true });
  for (const [name, id] of Object.entries(PHOTOS)) {
    const buf = await fetchBuf(unsplash(id, 2200), `${id}-2200.jpg`);
    await sharp(buf).resize({ width: 2000, withoutEnlargement: true }).webp({ quality: 78 }).toFile(path.join(IMG, `${name}.webp`));
    console.log("photo", name);
  }
}

async function hero() {
  await fs.mkdir(path.join(IMG, "hero"), { recursive: true });
  // Layer 1 — sky + mountains above a sea of clouds. Cool, moody grade like the reference.
  const sky = await fetchBuf(unsplash("1506905925346-21bda4d32df4", 2600), "hero-sky.jpg");
  await sharp(sky)
    .resize({ width: 2400 })
    .flop() // mirror so the summit sits above the trekker, leaving the left calm for typography
    .modulate({ saturation: 0.5, brightness: 0.8 })
    .recomb([[0.82, 0.12, 0.06], [0.04, 0.9, 0.08], [0.02, 0.12, 1.0]])
    .linear(0.92, 4)
    .webp({ quality: 80 })
    .toFile(path.join(IMG, "hero", "sky.webp"));

  // Layer 3 — foreground ridge with trail + trekker, cut out with a feathered polygon mask.
  const fgSrc = await fetchBuf(unsplash("1533240332313-0db49b459ad6", 2000), "hero-fg.jpg");
  const meta = await sharp(fgSrc).metadata();
  const s = meta.width / 1200; // polygon authored on a 1200×1800 reference
  const top = Math.round(1000 * s);
  const W = meta.width, H = meta.height - top;
  const pts = [
    [0, 1602], [80, 1524], [160, 1452], [260, 1392], [360, 1352], [440, 1340], [520, 1341],
    [552, 1318], [558, 1268], [566, 1244], [578, 1232], [592, 1229], [604, 1236], [610, 1256],
    [618, 1274], [624, 1300], [626, 1336], [660, 1347], [730, 1352], [790, 1312], [870, 1236],
    [930, 1186], [990, 1160], [1060, 1126], [1120, 1084], [1160, 1066], [1200, 1056],
    [1200, 1800], [0, 1800],
  ].map(([x, y]) => `${(x * s).toFixed(1)},${((y - 1000) * s).toFixed(1)}`).join(" ");
  const poly = await sharp(Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><polygon points="${pts}" fill="#fff"/></svg>`
  )).extractChannel(0).raw().toBuffer();
  const src = await sharp(fgSrc).extract({ left: 0, top, width: W, height: H }).removeAlpha().raw().toBuffer();
  // Key out haze / lake / sky pixels (bright + bluish) that the loose polygon still contains.
  const key = Buffer.alloc(W * H);
  for (let k = 0; k < W * H; k++) {
    const r = src[k * 3], g = src[k * 3 + 1], b = src[k * 3 + 2];
    const lum = 0.3 * r + 0.59 * g + 0.11 * b;
    const blueish = b - r; // grass is yellow-green (b << r); haze/lake is teal-grey (b >= r)
    const bg = Math.min(1, Math.max(0, (blueish + 4) / 14)) * Math.min(1, Math.max(0, (lum - 80) / 25));
    key[k] = Math.round(poly[k] * (1 - bg));
  }
  const mask = await sharp(key, { raw: { width: W, height: H, channels: 1 } }).median(3).blur(0.9).extractChannel(0).raw().toBuffer();
  const graded = await sharp(fgSrc)
    .extract({ left: 0, top, width: W, height: H })
    .modulate({ saturation: 0.9, brightness: 0.66 })
    .recomb([[1.02, 0.04, -0.02], [0.0, 0.96, 0.04], [-0.04, 0.06, 0.9]])
    .removeAlpha()
    .raw().toBuffer();
  await sharp(graded, { raw: { width: W, height: H, channels: 3 } }).joinChannel(mask, { raw: { width: W, height: H, channels: 1 } }).webp({ quality: 82, alphaQuality: 90 }).toFile(path.join(IMG, "hero", "foreground.webp"));
  console.log("hero layers", W, H);
}

/* ---------- procedural tileable clouds ---------- */
function makeNoise(seed) {
  const perm = new Uint8Array(512);
  let x = seed;
  const rnd = () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296);
  const p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  const grad = (h, x, y) => { const u = h & 1 ? x : -x; const v = h & 2 ? y : -y; return u + v; };
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  // periodic perlin in x with period px
  return (x, y, px) => {
    const X0 = Math.floor(x), Y0 = Math.floor(y), xf = x - X0, yf = y - Y0;
    const X = ((X0 % px) + px) % px, X1 = (X + 1) % px, Y = Y0 & 255, Y1 = (Y0 + 1) & 255;
    const h = (a, b) => perm[(perm[a & 255] + b) & 511];
    const n00 = grad(h(X, Y), xf, yf), n10 = grad(h(X1, Y), xf - 1, yf);
    const n01 = grad(h(X, Y1), xf, yf - 1), n11 = grad(h(X1, Y1), xf - 1, yf - 1);
    const u = fade(xf), v = fade(yf);
    return (n00 + u * (n10 - n00)) + v * ((n01 + u * (n11 - n01)) - (n00 + u * (n10 - n00)));
  };
}

async function clouds() {
  await fs.mkdir(path.join(IMG, "hero"), { recursive: true });
  const variants = [
    { name: "cloud-far", seed: 7, W: 2048, H: 512, base: 4, cover: 0.5, soft: 0.55 },
    { name: "cloud-near", seed: 21, W: 2048, H: 640, base: 3, cover: 0.42, soft: 0.6 },
  ];
  for (const v of variants) {
    const noise = makeNoise(v.seed);
    const px = Buffer.alloc(v.W * v.H * 4);
    for (let y = 0; y < v.H; y++) {
      const ny = y / v.H;
      const vertical = Math.sin(Math.PI * ny) ** 1.4; // fade at top and bottom
      for (let x = 0; x < v.W; x++) {
        let f = 0, amp = 0.5, freq = v.base;
        for (let o = 0; o < 6; o++) {
          const period = freq;
          f += amp * noise((x / v.W) * period, ny * freq * (v.H / v.W) * 2.2 + o * 17, period);
          amp *= 0.5; freq *= 2;
        }
        let d = (f + 0.5 - v.cover) / v.soft;
        d = Math.max(0, Math.min(1, d));
        d = d * d * (3 - 2 * d) * vertical;
        const i = (y * v.W + x) * 4;
        const shade = 228 + Math.round(f * 40);
        px[i] = shade; px[i + 1] = shade + 3; px[i + 2] = shade + 6; px[i + 3] = Math.round(d * 235);
      }
    }
    await sharp(px, { raw: { width: v.W, height: v.H, channels: 4 } }).blur(1.2).webp({ quality: 70, alphaQuality: 70 }).toFile(path.join(IMG, "hero", `${v.name}.webp`));
    console.log("cloud", v.name);
  }
}

/* ---------- terrain (real DEM) ---------- */
// Bounding box covering Kashmir → Rajasthan → Uttarakhand.
export const BBOX = { west: 68.6, east: 81.6, south: 23.6, north: 36.2 };
const Z = 7;
const lon2x = (lon, z) => ((lon + 180) / 360) * 2 ** z;
const lat2y = (lat, z) => { const r = (lat * Math.PI) / 180; return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z; };

async function terrain() {
  await fs.mkdir(TERRAIN, { recursive: true });
  const x0 = lon2x(BBOX.west, Z), x1 = lon2x(BBOX.east, Z), y0 = lat2y(BBOX.north, Z), y1 = lat2y(BBOX.south, Z);
  const tx0 = Math.floor(x0), tx1 = Math.floor(x1), ty0 = Math.floor(y0), ty1 = Math.floor(y1);
  const cols = tx1 - tx0 + 1, rows = ty1 - ty0 + 1;
  const comps = [];
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
    const buf = await fetchBuf(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${tx}/${ty}.png`, `dem-${Z}-${tx}-${ty}.png`);
    comps.push({ input: buf, left: (tx - tx0) * 256, top: (ty - ty0) * 256 });
  }
  const mosaic = await sharp({ create: { width: cols * 256, height: rows * 256, channels: 3, background: "#000" } })
    .composite(comps).removeAlpha().raw().toBuffer();
  const MW = cols * 256;
  const cx = Math.round((x0 - tx0) * 256), cy = Math.round((y0 - ty0) * 256);
  const cw = Math.round((x1 - x0) * 256), ch = Math.round((y1 - y0) * 256);
  const OUT = 512;
  const OH = Math.round((OUT * ch) / cw);
  // decode + resample (bilinear)
  const elev = new Float32Array(OUT * OH);
  const at = (x, y) => { const i = (y * MW + x) * 3; return mosaic[i] * 256 + mosaic[i + 1] + mosaic[i + 2] / 256 - 32768; };
  let max = 0;
  for (let j = 0; j < OH; j++) for (let i = 0; i < OUT; i++) {
    const sx = cx + (i / (OUT - 1)) * (cw - 1), sy = cy + (j / (OH - 1)) * (ch - 1);
    const ix = Math.floor(sx), iy = Math.floor(sy), fx = sx - ix, fy = sy - iy;
    const e = at(ix, iy) * (1 - fx) * (1 - fy) + at(ix + 1, iy) * fx * (1 - fy) + at(ix, iy + 1) * (1 - fx) * fy + at(ix + 1, iy + 1) * fx * fy;
    const v = Math.max(0, e);
    elev[j * OUT + i] = v; if (v > max) max = v;
  }
  // 16-bit precision packed into R (high) + G (low) of an 8-bit PNG
  const png = Buffer.alloc(OUT * OH * 3);
  for (let k = 0; k < elev.length; k++) {
    const q = Math.round((elev[k] / max) * 65535);
    png[k * 3] = q >> 8; png[k * 3 + 1] = q & 255; png[k * 3 + 2] = 0;
  }
  await sharp(png, { raw: { width: OUT, height: OH, channels: 3 } }).png().toFile(path.join(TERRAIN, "height.png"));

  // Shaded relief (2D fallback) with hypsometric tint
  const R = Buffer.alloc(OUT * OH * 3);
  const E = (i, j) => elev[Math.min(OH - 1, Math.max(0, j)) * OUT + Math.min(OUT - 1, Math.max(0, i))];
  const tint = (e) => {
    const stops = [[0, [196, 186, 150]], [300, [176, 172, 130]], [800, [110, 128, 92]], [2000, [62, 86, 66]], [3500, [120, 116, 104]], [4800, [214, 214, 210]], [6500, [250, 250, 250]]];
    for (let s = 1; s < stops.length; s++) if (e <= stops[s][0]) { const [a, ca] = stops[s - 1], [b, cb] = stops[s]; const t = (e - a) / (b - a); return ca.map((c, k) => c + (cb[k] - c) * t); }
    return stops.at(-1)[1];
  };
  for (let j = 0; j < OH; j++) for (let i = 0; i < OUT; i++) {
    const dx = (E(i + 1, j) - E(i - 1, j)) / 2, dy = (E(i, j + 1) - E(i, j - 1)) / 2;
    const k = 0.0016; const nx = -dx * k, ny = -dy * k; const nl = Math.hypot(nx, ny, 1);
    const shade = Math.max(0, (nx * -0.6 + ny * -0.6 + 0.55) / nl) * 1.15;
    const c = tint(E(i, j));
    for (let ch2 = 0; ch2 < 3; ch2++) R[(j * OUT + i) * 3 + ch2] = Math.max(0, Math.min(255, c[ch2] * (0.35 + shade * 0.75)));
  }
  await sharp(R, { raw: { width: OUT, height: OH, channels: 3 } }).resize(OUT * 2).webp({ quality: 82 }).toFile(path.join(TERRAIN, "relief.webp"));

  const meta = { bbox: BBOX, projection: "web-mercator", width: OUT, height: OH, maxElevation: Math.round(max),
    mercator: { x0: x0 / 2 ** Z, x1: x1 / 2 ** Z, y0: y0 / 2 ** Z, y1: y1 / 2 ** Z },
    source: "AWS Open Data Terrain Tiles (terrarium), zoom " + Z };
  await fs.writeFile(path.join(TERRAIN, "meta.json"), JSON.stringify(meta, null, 2));
  console.log("terrain", OUT, OH, "max", Math.round(max));
}

const task = process.argv[2];
const tasks = { photos, hero, clouds, terrain };
for (const [k, fn] of Object.entries(tasks)) if (!task || task === k) await fn();

/* ---------- ridge: split sky.webp into a transparent-sky mountain layer (for the Sunrise hero) ---------- */
async function ridge() {
  const src = path.join(IMG, "hero", "sky.webp");
  const meta = await sharp(src).metadata();
  const W = 600, H = Math.round((W * meta.height) / meta.width);
  const { data } = await sharp(src).resize(W, H).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const lum = (x, y) => { const i = (y * W + x) * 3; return [data[i], data[i + 1], data[i + 2]]; };
  const ridgeY = new Float32Array(W);
  for (let x = 0; x < W; x++) {
    let ema = lum(x, 2).slice(), hit = 0, y0 = H - 1;
    for (let y = 3; y < H; y++) {
      const c = lum(x, y);
      const L = (c[0] + c[1] + c[2]) / 3, Le = (ema[0] + ema[1] + ema[2]) / 3;
      const darker = Le - L > 9; // mountains are darker than the sky…
      const snow = L - Le > 12 && Math.abs(c[0] - c[2]) < 14; // …or bright and colour-neutral (snow), unlike warm clouds
      if (darker || snow) {
        if (++hit >= 3) {
          // accept only if the change persists (mountains continue downward; thin cloud bands don't)
          let solid = 0;
          for (let k = 0; k < 40 && y + k < H; k++) { const q = lum(x, y + k); const Lq = (q[0] + q[1] + q[2]) / 3; if (Le - Lq > 9 || Lq - Le > 12) solid++; }
          // Peaks (right of 42%) mix snow and rock, so the persistence test is only used on the cloudy left.
          if (solid >= 34 || x > W * 0.42) { y0 = y - 3; break; }
          hit = 0;
        }
      } else { hit = 0; for (let k = 0; k < 3; k++) ema[k] = ema[k] * 0.85 + c[k] * 0.15; }
    }
    ridgeY[x] = y0;
  }
  // median (7) then slight erosion so snow edges stay crisp
  const med = Float32Array.from(ridgeY, (_, x) => { const w = []; for (let k = -3; k <= 3; k++) w.push(ridgeY[Math.min(W - 1, Math.max(0, x + k))]); return w.sort((a, b) => a - b)[3]; });
  // left horizon: replace columns that jump well above a wide neighbourhood median (glow/cloud artefacts)
  for (let x = 0; x < W * 0.42; x++) {
    const w = []; for (let k = -24; k <= 24; k++) w.push(med[Math.min(W - 1, Math.max(0, x + k))]);
    const wm = w.sort((a, b) => a - b)[36];
    if (wm - med[x] > 8) med[x] = wm;
  }
  const edge = med[Math.round(W * 0.1)];
  for (let x = 0; x < W * 0.1; x++) med[x] = Math.max(med[x], edge - 4);
  const s = meta.width / W;
  const pts = Array.from(med, (y, x) => `${(x * s).toFixed(1)},${(y * s + 1.5 * s).toFixed(1)}`).join(" ");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${meta.width}" height="${meta.height}"><polygon fill="#fff" points="0,${meta.height} ${pts} ${meta.width},${meta.height}"/></svg>`;
  const mask = await sharp(Buffer.from(svg)).blur(1.4).extractChannel(0).raw().toBuffer();
  const rgb = await sharp(src).removeAlpha().raw().toBuffer();
  await sharp(rgb, { raw: { width: meta.width, height: meta.height, channels: 3 } })
    .joinChannel(mask, { raw: { width: meta.width, height: meta.height, channels: 1 } })
    .webp({ quality: 78, alphaQuality: 85 })
    .toFile(path.join(IMG, "hero", "mountains.webp"));
  // sample sky colours for the CSS sky (top, mid, horizon above the ridge)
  const minRidge = Math.min(...med);
  const sample = (fy) => { const y = Math.round(fy); let r = 0, g = 0, b = 0; for (let x = 0; x < W; x += 6) { const c = lum(x, Math.min(y, Math.round(med[x]) - 4)); r += c[0]; g += c[1]; b += c[2]; } const n = Math.ceil(W / 6); return `rgb(${Math.round(r / n)},${Math.round(g / n)},${Math.round(b / n)})`; };
  console.log("ridge minY", (minRidge / H).toFixed(3), "maxY", (Math.max(...med) / H).toFixed(3), "sky top", sample(4), "mid", sample(minRidge * 0.6), "horizon", sample(minRidge * 0.95));
}
if (task === "ridge") await ridge();

/* ---------- mobile art-direction crops (portrait, small) so phones never download desktop-size hero layers ---------- */
async function heroMobile() {
  const H = path.join(IMG, "hero");
  // mountains: keep the main summit (≈ x 0.50–0.92 of the frame), full height
  const m = await sharp(path.join(H, "mountains.webp")).metadata();
  await sharp(path.join(H, "mountains.webp"))
    .extract({ left: Math.round(m.width * 0.5), top: 0, width: Math.round(m.width * 0.42), height: m.height })
    .resize({ width: 900 }).webp({ quality: 74, alphaQuality: 80 }).toFile(path.join(H, "mountains-mobile.webp"));
  // foreground: centre on the trekker (x ≈ 0.49)
  const f = await sharp(path.join(H, "foreground.webp")).metadata();
  const fw = Math.round(f.width * 0.56);
  await sharp(path.join(H, "foreground.webp"))
    .extract({ left: Math.round(f.width * 0.49 - fw / 2), top: 0, width: fw, height: f.height })
    .resize({ width: 900 }).webp({ quality: 74, alphaQuality: 80 }).toFile(path.join(H, "foreground-mobile.webp"));
  for (const n of ["mountains.webp", "mountains-mobile.webp", "foreground.webp", "foreground-mobile.webp"]) {
    const mm = await sharp(path.join(H, n)).metadata();
    console.log(n, mm.width, mm.height, Math.round((await fs.stat(path.join(H, n))).size / 1024) + "KB");
  }
}
if (task === "hero-mobile") await heroMobile();
