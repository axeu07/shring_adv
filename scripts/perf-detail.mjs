// Dev QA: per-interaction latency + long-task timeline (attributes TBT/INP to causes).
//   node scripts/perf-detail.mjs <baseUrl> [mobile|desktop]
import puppeteer from "puppeteer-core";

const [, , base, profile = "mobile"] = process.argv;
const browser = await puppeteer.launch({ executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage();
const cdp = await page.createCDPSession();
const mobile = profile === "mobile";
await cdp.send("Emulation.setCPUThrottlingRate", { rate: mobile ? 4 : 1 });
await page.setViewport(mobile ? { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { width: 1440, height: 900 });
await page.evaluateOnNewDocument(() => {
  window.__lt = [];
  window.__ev = [];
  new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: "longtask", buffered: true });
  new PerformanceObserver((l) =>
    l.getEntries().forEach((e) => e.interactionId && window.__ev.push([e.name, Math.round(e.duration), Math.round(e.processingEnd - e.processingStart), e.target?.textContent?.trim().slice(0, 24)]))
  ).observe({ type: "event", buffered: true, durationThreshold: 16 });
});
await page.goto(base + "/", { waitUntil: "load" });
await new Promise((r) => setTimeout(r, 5000));
console.log("longtasks during load:", JSON.stringify(await page.evaluate(() => window.__lt)));
await page.evaluate(() => (window.__lt = []));
for (const t of await page.$$('[role="tab"]')) {
  try {
    await t.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await new Promise((r) => setTimeout(r, 700));
    await (mobile ? t.tap() : t.click());
    await new Promise((r) => setTimeout(r, 900));
  } catch {}
}
console.log("events:", JSON.stringify(await page.evaluate(() => window.__ev.filter((e) => ["pointerup", "click", "pointerdown"].includes(e[0])))));
console.log("longtasks during interactions:", JSON.stringify(await page.evaluate(() => window.__lt)));
await browser.close();
