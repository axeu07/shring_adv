// Tiles rendered brochure pages into readable review sheets (dev utility).
import sharp from "sharp"; import fs from "fs"; import path from "path";
const [,, pagesDir, outDir, perSheet = "4", colW = "640"] = process.argv;
fs.mkdirSync(outDir, { recursive: true });
for (const slug of fs.readdirSync(pagesDir)) {
  const files = fs.readdirSync(path.join(pagesDir, slug)).filter(f => f.endsWith(".jpg")).sort();
  const n = +perSheet, W = +colW, cols = 2;
  for (let s = 0; s * n < files.length; s++) {
    const chunk = files.slice(s * n, s * n + n);
    const bufs = await Promise.all(chunk.map(f => sharp(path.join(pagesDir, slug, f)).resize({ width: W }).toBuffer({ resolveWithObject: true })));
    const rowH = [];
    bufs.forEach((b, i) => { const r = Math.floor(i / cols); rowH[r] = Math.max(rowH[r] || 0, b.info.height); });
    const tops = rowH.reduce((a, h, i) => (a.push(i ? a[i - 1] + rowH[i - 1] : 0), a), []);
    await sharp({ create: { width: W * cols, height: rowH.reduce((a, b) => a + b, 0), channels: 3, background: "#fff" } })
      .composite(bufs.map((b, i) => ({ input: b.data, left: (i % cols) * W, top: tops[Math.floor(i / cols)] })))
      .jpeg({ quality: 70 }).toFile(path.join(outDir, `${slug}-${s + 1}.jpg`));
  }
}
