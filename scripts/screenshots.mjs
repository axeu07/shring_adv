/**
 * Dev QA: responsive screenshots + overflow check using the locally installed Edge/Chrome.
 *   node scripts/screenshots.mjs <baseUrl> <outDir> [path ...]
 */
import puppeteer from "puppeteer-core";
import fs from "node:fs";

const [, , base = "http://localhost:3123", out = "shots", ...paths] = process.argv;
const exe = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe"].find((p) => fs.existsSync(p));
fs.mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({ executablePath: exe, headless: true, args: ["--disable-gpu", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const devices = { desktop: { width: 1440, height: 900, deviceScaleFactor: 1 }, mobile: { width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true } };

for (const path of paths.length ? paths : ["/"]) {
  for (const [name, vp] of Object.entries(devices)) {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await page.setViewport(vp);
    await page.goto(base + path, { waitUntil: "networkidle2", timeout: 60000 });
    // scroll through to trigger reveals / lazy media, then back to top
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < h; y += vp.height * 0.8) { await page.evaluate((yy) => window.scrollTo(0, yy), y); await new Promise((r) => setTimeout(r, 250)); }
    await page.evaluate(() => window.scrollTo(0, 0));
    await new Promise((r) => setTimeout(r, 1500));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    const slug = path === "/" ? "home" : path.replace(/\W+/g, "-").replace(/^-|-$/g, "");
    await page.screenshot({ path: `${out}/${slug}-${name}.png`, fullPage: true });
    console.log(`${path} [${name}] height=${h} overflowX=${overflow}px errors=${errors.length ? errors.slice(0, 3).join(" | ") : 0}`);
    await page.close();
  }
}
await browser.close();
