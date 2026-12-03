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

const lon2x = (lon, z) => ((lon + 180) / 360) * 2 ** z;
const lat2y = (lat, z) => { const r = (lat * Math.PI) / 180; return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z; };

const ZT = 9; // DEM zoom for the detail textures (~250 m/px)
const VEX = 0.045; // world units per km of elevation on the mesh (≈5.5× vertical exaggeration)
const NORMAL_BOOST = 1.35; // normal-map relief is a bit stronger than the mesh, for crisp ridgelines
const TEX = 4096; // colour / normal map size (square, ≤ 4096 so every GPU can sample it)
const GEO_W = 1024; // height.png width (mesh + marker sampling)

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Separable box blur (running sum), repeated `passes` times ≈ gaussian. */
function blur(src, W, H, r, passes = 2) {
  let a = Float32Array.from(src), b = new Float32Array(W * H);
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < H; y++) {
      const o = y * W; let s = 0;
      for (let x = -r; x <= r; x++) s += a[o + Math.min(W - 1, Math.max(0, x))];
      for (let x = 0; x < W; x++) {
        b[o + x] = s / (2 * r + 1);
        s += a[o + Math.min(W - 1, x + r + 1)] - a[o + Math.max(0, x - r)];
      }
    }
    for (let x = 0; x < W; x++) {
      let s = 0;
      for (let y = -r; y <= r; y++) s += b[Math.min(H - 1, Math.max(0, y)) * W + x];
      for (let y = 0; y < H; y++) {
        a[y * W + x] = s / (2 * r + 1);
        s += b[Math.min(H - 1, y + r + 1) * W + x] - b[Math.max(0, y - r) * W + x];
      }
    }
  }
  return a;
}

/** Smooth 2D value noise + fbm, deterministic. */
function valueNoise(seed) {
  const hash = (x, y) => { let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const n = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  return (x, y, oct = 4) => { let s = 0, amp = 0.5, f = 1, norm = 0; for (let o = 0; o < oct; o++) { s += n(x * f, y * f) * amp; norm += amp; amp *= 0.5; f *= 2.03; } return s / norm; };
}

async function terrain() {
  await fs.mkdir(TERRAIN, { recursive: true });
  const x0 = lon2x(BBOX.west, ZT), x1 = lon2x(BBOX.east, ZT), y0 = lat2y(BBOX.north, ZT), y1 = lat2y(BBOX.south, ZT);
  const tx0 = Math.floor(x0), tx1 = Math.floor(x1), ty0 = Math.floor(y0), ty1 = Math.floor(y1);
  const cols = tx1 - tx0 + 1, rows = ty1 - ty0 + 1, MW = cols * 256, MH = rows * 256;

  // 1. Mosaic the terrarium tiles into one float elevation grid.
  const mosaic = new Float32Array(MW * MH);
  const jobs = [];
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) jobs.push([tx, ty]);
  let next = 0, done = 0;
  await Promise.all(Array.from({ length: 12 }, async () => {
    while (next < jobs.length) {
      const [tx, ty] = jobs[next++];
      let buf;
      for (let attempt = 0; ; attempt++) {
        try { buf = await fetchBuf(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${ZT}/${tx}/${ty}.png`, `dem-${ZT}-${tx}-${ty}.png`); break; }
        catch (e) { if (attempt > 3) throw e; await new Promise((r) => setTimeout(r, 1000 * (attempt + 1))); }
      }
      const { data, info } = await sharp(buf).raw().toBuffer({ resolveWithObject: true });
      const ox = (tx - tx0) * 256, oy = (ty - ty0) * 256, ch = info.channels;
      for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
        const i = (y * 256 + x) * ch;
        mosaic[(oy + y) * MW + ox + x] = Math.max(0, data[i] * 256 + data[i + 1] + data[i + 2] / 256 - 32768);
      }
      if (++done % 50 === 0) console.log("dem tiles", done, "/", jobs.length);
    }
  }));

  // 2. Resample the bbox crop onto a square TEX×TEX grid (u: west→east, v: north→south).
  const cx = (x0 - tx0) * 256, cy = (y0 - ty0) * 256, cw = (x1 - x0) * 256, chh = (y1 - y0) * 256;
  const sampleM = (sx, sy) => {
    const ix = Math.min(MW - 2, Math.floor(sx)), iy = Math.min(MH - 2, Math.floor(sy)), fx = sx - ix, fy = sy - iy;
    const a = mosaic[iy * MW + ix], b = mosaic[iy * MW + ix + 1], c = mosaic[(iy + 1) * MW + ix], d = mosaic[(iy + 1) * MW + ix + 1];
    return a * (1 - fx) * (1 - fy) + b * fx * (1 - fy) + c * (1 - fx) * fy + d * fx * fy;
  };
  const N = TEX;
  const elev = new Float32Array(N * N);
  let max = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const e = sampleM(cx + (i / (N - 1)) * cw, cy + (j / (N - 1)) * chh);
    elev[j * N + i] = e; if (e > max) max = e;
  }
  const aspect = chh / cw; // true mercator aspect (depth / width) of the map
  console.log("dem grid", N, "max", Math.round(max));

  // 3. Mesh heightfield (true aspect, 16-bit in R/G).
  const GH = Math.round(GEO_W * aspect);
  const soft = blur(elev, N, N, 1, 1);
  const png = Buffer.alloc(GEO_W * GH * 3);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GEO_W; i++) {
    const sx = (i / (GEO_W - 1)) * (N - 1), sy = (j / (GH - 1)) * (N - 1);
    const ix = Math.min(N - 2, Math.floor(sx)), iy = Math.min(N - 2, Math.floor(sy)), fx = sx - ix, fy = sy - iy;
    const e = soft[iy * N + ix] * (1 - fx) * (1 - fy) + soft[iy * N + ix + 1] * fx * (1 - fy) + soft[(iy + 1) * N + ix] * (1 - fx) * fy + soft[(iy + 1) * N + ix + 1] * fx * fy;
    const q = Math.round(Math.min(1, e / max) * 65535), k = (j * GEO_W + i) * 3;
    png[k] = q >> 8; png[k + 1] = q & 255;
  }
  await sharp(png, { raw: { width: GEO_W, height: GH, channels: 3 } }).png({ compressionLevel: 9 }).toFile(path.join(TERRAIN, "height.png"));

  // 4. Derived fields: slope, aspect, local relief (ambient occlusion) and regional elevation (rain shadow).
  const latOfRow = (j) => { const yM = (y0 + (j / (N - 1)) * (y1 - y0)) / 2 ** ZT; return (Math.atan(Math.sinh(Math.PI * (1 - 2 * yM))) * 180) / Math.PI; };
  const lonOfCol = (i) => BBOX.west + (i / (N - 1)) * (BBOX.east - BBOX.west);
  const pxM = (j) => (40075016 * Math.cos((latOfRow(j) * Math.PI) / 180)) / (256 * 2 ** ZT) * (cw / (N - 1)); // ground metres per texel (x)
  const pyRatio = (chh / (N - 1)) / (cw / (N - 1)); // texel height / width in mercator units
  const E = (i, j) => elev[Math.min(N - 1, Math.max(0, j)) * N + Math.min(N - 1, Math.max(0, i))];

  const valley = blur(elev, N, N, 6, 2);   // ~3 km neighbourhood
  const basin = blur(elev, N, N, 28, 2);   // ~15 km neighbourhood
  // regional mean elevation on a coarse grid, ~80 km radius → Tibetan plateau / Ladakh rain shadow
  const C = 256, f = N / C, coarse = new Float32Array(C * C);
  for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) coarse[j * C + i] = elev[Math.floor((j + 0.5) * f) * N + Math.floor((i + 0.5) * f)];
  const regional = blur(coarse, C, C, 6, 3);
  const regionalAt = (i, j) => { const x = Math.min(C - 1.001, i / f), y = Math.min(C - 1.001, j / f), xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi; return regional[yi * C + xi] * (1 - fx) * (1 - fy) + regional[yi * C + xi + 1] * fx * (1 - fy) + regional[(yi + 1) * C + xi] * (1 - fx) * fy + regional[(yi + 1) * C + xi + 1] * fx * fy; };

  const noise = valueNoise(11), fine = valueNoise(37), fields = valueNoise(53);
  const P = {
    snow: [238, 242, 247], snowShade: [208, 218, 232],
    rock: [104, 98, 90], rockLight: [146, 138, 126],
    aridRock: [156, 132, 104], aridLight: [190, 168, 134], aridDark: [118, 98, 80],
    meadow: [112, 116, 76], meadowDry: [140, 130, 92],
    conifer: [30, 50, 34], broadleaf: [48, 74, 42], foothill: [72, 92, 52],
    farm: [104, 116, 70], farmDry: [150, 140, 98], sand: [212, 188, 142], sandDark: [184, 156, 112],
  };

  const color = Buffer.alloc(N * N * 3);
  const normal = Buffer.alloc(N * N * 3);
  const shade2d = Buffer.alloc(N * N * 3);
  const dxW = 10 / (N - 1), dzW = (10 * aspect) / (N - 1); // world units per texel (mesh WIDTH = 10)
  const k = (VEX * NORMAL_BOOST) / 1000;
  const L = [-0.62, 0.62, -0.48]; { const l = Math.hypot(...L); L[0] /= l; L[1] /= l; L[2] /= l; }

  for (let j = 0; j < N; j++) {
    const mx = pxM(j), my = mx * pyRatio, lat = latOfRow(j);
    for (let i = 0; i < N; i++) {
      const idx = j * N + i, e = elev[idx];
      const gx = (E(i + 1, j) - E(i - 1, j)) / 2, gy = (E(i, j + 1) - E(i, j - 1)) / 2; // m per texel, gy: towards south
      const sx = gx / mx, sy = gy / my, grad = Math.hypot(sx, sy);
      const slope = (Math.atan(grad) * 180) / Math.PI;
      const north = grad > 0.02 ? sy / grad : 0; // +1 = face looks north (downhill to the north)

      // object-space normal (x east, y up, z south)
      let nx = -(gx * k) / dxW, nz = -(gy * k) / dzW, ny = 1;
      const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
      normal[idx * 3] = Math.round((nx * 0.5 + 0.5) * 255);
      normal[idx * 3 + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      normal[idx * 3 + 2] = Math.round((nz * 0.5 + 0.5) * 255);

      const lon = lonOfCol(i);
      const nA = noise(i / 90, j / 90, 5), nB = fine(i / 9, j / 9, 3);
      const reg = regionalAt(i, j);
      const arid = Math.max(
        smooth(3000, 4300, reg + (nA - 0.5) * 500),                                          // trans-Himalayan rain shadow
        smooth(-0.4, 1.6, 75.6 - lon - (lat - 24) * 0.35) * smooth(31.2, 29.6, lat) * smooth(900, 300, e) // Thar desert
      );
      const relief = valley[idx] - e;  // >0 in gullies / valley floors
      const bowl = basin[idx] - e;

      // wet (monsoon side) land cover by altitude
      // farmland on flat ground, forest wherever the land is rugged
      const nF = fields(i / 14, j / 14, 4);
      const farmland = mix3(P.farm, P.farmDry, 0.25 + 0.4 * smooth(0.3, 0.75, nF) + (nB - 0.5) * 0.15);
      let forest = e < 1600 ? mix3(P.foothill, P.broadleaf, smooth(300, 1100, e) * (0.6 + 0.4 * nA)) : mix3(P.broadleaf, P.conifer, smooth(1600, 2600, e));
      const rugged = smooth(4, 11, slope + (nA - 0.5) * 4) * smooth(2400, 1400, e) + smooth(1400, 2400, e);
      let wet = mix3(farmland, forest, Math.min(1, rugged));
      const treeline = 3650 + (nA - 0.5) * 500 + north * 180;
      wet = mix3(wet, mix3(P.meadow, P.meadowDry, nB * 0.6), smooth(treeline - 250, treeline + 250, e));
      wet = mix3(wet, mix3(P.rock, P.rockLight, nB), smooth(4300, 5000, e + (nA - 0.5) * 400));

      // dry (desert / cold-desert) land cover
      let dry;
      if (e < 700) dry = mix3(P.sand, P.sandDark, smooth(0.3, 0.8, nA) * 0.7 + nB * 0.3);
      else dry = mix3(mix3(P.aridDark, P.aridRock, smooth(0.25, 0.7, nA)), P.aridLight, smooth(0.55, 0.9, nB) * 0.6);
      // green irrigated valley floors in Ladakh / Spiti
      dry = mix3(dry, P.meadow, smooth(25, 120, bowl) * smooth(12, 4, slope) * smooth(4600, 3600, e) * 0.55);

      let c = mix3(wet, dry, arid);

      // bare rock on steep faces (cliffs hold little vegetation or snow)
      const rockAmt = smooth(e > 2500 ? 22 : 30, e > 2500 ? 34 : 44, slope + (nB - 0.5) * 8);
      c = mix3(c, mix3(arid > 0.5 ? P.aridDark : P.rock, P.rockLight, nB * 0.7), rockAmt * 0.85);

      // snow: lower on shady north faces, higher in the dry rain shadow, thinner on cliffs
      const snowline = 4600 + arid * 750 - north * 380 + (nA - 0.5) * 420;
      let snow = smooth(snowline - 120, snowline + 320, e) * (1 - smooth(34, 52, slope) * 0.65);
      snow = Math.min(1, snow * (0.85 + nB * 0.4));
      c = mix3(c, mix3(P.snow, P.snowShade, Math.max(0, -nx) * 0.0 + smooth(0, 1, north) * 0.35), snow);

      // ambient occlusion: darken gullies & valleys, lift ridges
      const ao = 1 - smooth(0, 220, relief) * 0.28 - smooth(0, 900, bowl) * 0.12 + smooth(0, 160, -relief) * 0.08;
      for (let q = 0; q < 3; q++) color[idx * 3 + q] = Math.max(0, Math.min(255, c[q] * ao));

      // 2D fallback: same colours with baked hillshade
      const lambert = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
      const sh = 0.42 + lambert * 0.75;
      for (let q = 0; q < 3; q++) shade2d[idx * 3 + q] = Math.max(0, Math.min(255, c[q] * ao * sh));
    }
    if (j % 512 === 0) console.log("texturing", j, "/", N);
  }
  const raw = { raw: { width: N, height: N, channels: 3 } };
  await sharp(color, raw).webp({ quality: 80, smartSubsample: true }).toFile(path.join(TERRAIN, "color.webp"));
  await sharp(normal, raw).webp({ quality: 72 }).toFile(path.join(TERRAIN, "normal.webp"));
  await sharp(shade2d, raw).resize(2048, Math.round(2048 * aspect)).webp({ quality: 82 }).toFile(path.join(TERRAIN, "relief.webp"));

  const meta = { bbox: BBOX, projection: "web-mercator", width: GEO_W, height: GH, maxElevation: Math.round(max), verticalExaggeration: VEX,
    mercator: { x0: x0 / 2 ** ZT, x1: x1 / 2 ** ZT, y0: y0 / 2 ** ZT, y1: y1 / 2 ** ZT },
    source: "AWS Open Data Terrain Tiles (terrarium), zoom " + ZT };
  await fs.writeFile(path.join(TERRAIN, "meta.json"), JSON.stringify(meta, null, 2));
  console.log("terrain", GEO_W, GH, "max", Math.round(max));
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
