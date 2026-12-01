/**
 * Dev QA: viewport frames through the scroll story (CSS scroll timelines need real scrolling,
 * so full-page screenshots can't show them).
 *   node scripts/story-frames.mjs <baseUrl> <outDir> [desktop|mobile]
 */
import puppeteer from "puppeteer-core";
import fs from "node:fs";

const [, , base, out, profile = "desktop"] = process.argv;
fs.mkdirSync(out, { recursive: true });
const mobile = profile === "mobile";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage();
await page.setViewport(mobile ? { width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true } : { width: 1440, height: 900 });
await page.goto(base + "/", { waitUntil: "load", timeout: 120000 });
await new Promise((r) => setTimeout(r, 3800)); // let the CSS sunrise finish

const vh = mobile ? 844 : 900;
const scrollTo = async (y) => {
  if (mobile) await page.evaluate((yy) => window.scrollTo(0, yy), y);
  else {
    await page.mouse.move(720, 450);
    for (let k = 0; k < 80; k++) {
      const cur = await page.evaluate(() => window.scrollY);
      const d = y - cur;
      if (Math.abs(d) < 30) break;
      await page.mouse.wheel({ deltaY: Math.max(-400, Math.min(400, d)) });
      await new Promise((r) => setTimeout(r, 60));
    }
  }
  await new Promise((r) => setTimeout(r, 900));
};

const shots = [["0-hero", 0], ["1-hero-30", vh * 0.3], ["2-hero-60", vh * 0.6], ["3-hero-90", vh * 0.9], ["4-handoff", vh * 1.3]];
for (const [name, y] of shots) { await scrollTo(y); await page.screenshot({ path: `${out}/${profile}-${name}.png` }); }
const chapters = await page.evaluate(() => Array.from(document.querySelectorAll("[data-chapter]")).map((el) => el.getBoundingClientRect().top + window.scrollY));
for (const [i, top] of chapters.entries()) {
  if (i === 0) continue;
  await scrollTo(top - vh * 0.35);
  await page.screenshot({ path: `${out}/${profile}-c${i + 1}-enter.png` });
  await scrollTo(top + vh * 0.15);
  await page.screenshot({ path: `${out}/${profile}-c${i + 1}-in.png` });
}
console.log("frames", (await fs.promises.readdir(out)).filter((f) => f.startsWith(profile)).length, "sd:", await page.evaluate(() => document.documentElement.classList.contains("sd")));
await browser.close();
