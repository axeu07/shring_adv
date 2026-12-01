/**
 * Dev QA: Core Web Vitals-style measurement against a production build, using local Edge/Chrome.
 *   node scripts/perf.mjs <baseUrl> [path] [label]
 * Profiles: "mobile" (390×844, 4× CPU throttle, ~4G: 9 Mbps / 150 ms RTT) and "desktop" (unthrottled).
 * Reports LCP, CLS, TBT (sum of long-task time >50 ms until 10 s), JS/total transfer, and
 * interaction latency (max Event Timing duration for real taps on filters / tabs) as an INP proxy.
 */
import puppeteer from "puppeteer-core";
import fs from "node:fs";

const [, , base = "http://localhost:3123", path = "/", label = ""] = process.argv;
const exe = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe"].find((p) => fs.existsSync(p));
const browser = await puppeteer.launch({ executablePath: exe, headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });

const profiles = {
  mobile: { vp: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, cpu: 4, net: { offline: false, latency: 150, downloadThroughput: (9 * 1024 * 1024) / 8, uploadThroughput: (1.5 * 1024 * 1024) / 8 } },
  desktop: { vp: { width: 1440, height: 900, deviceScaleFactor: 1 }, cpu: 1, net: null },
};

for (const [name, p] of Object.entries(profiles)) {
  const page = await browser.newPage();
  const cdp = await page.createCDPSession();
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  if (p.net) await cdp.send("Network.emulateNetworkConditions", p.net);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: p.cpu });
  await page.setViewport(p.vp);
  let js = 0, total = 0, img = 0, media = 0, requests = 0;
  cdp.on("Network.loadingFinished", (e) => { total += e.encodedDataLength; requests++; });
  const types = new Map();
  cdp.on("Network.responseReceived", (e) => types.set(e.requestId, e.type));
  cdp.on("Network.loadingFinished", (e) => {
    const t = types.get(e.requestId);
    if (t === "Script") js += e.encodedDataLength;
    if (t === "Image") img += e.encodedDataLength;
    if (t === "Media") media += e.encodedDataLength;
  });
  await page.evaluateOnNewDocument(() => {
    window.__v = { lcp: 0, cls: 0, tbt: 0, inp: 0, lcpEl: "" };
    new PerformanceObserver((l) => { for (const e of l.getEntries()) { window.__v.lcp = e.startTime; window.__v.lcpEl = (e.element?.tagName || "") + " " + (e.url || "").slice(-50); } }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__v.cls += e.value; }).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.startTime < 10000) window.__v.tbt += Math.max(0, e.duration - 50); }).observe({ type: "longtask", buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.interactionId) window.__v.inp = Math.max(window.__v.inp, e.duration); }).observe({ type: "event", buffered: true, durationThreshold: 16 });
  });
  const t0 = Date.now();
  await page.goto(base + path, { waitUntil: "load", timeout: 180000 });
  const loadMs = Date.now() - t0;
  await new Promise((r) => setTimeout(r, 4000));
  // interactions: tap a few real controls (filters / tabs / buttons) to estimate INP
  const targets = await page.$$('[role="tab"]');
  for (const t of targets.slice(0, 4)) {
    try { await t.evaluate((el) => el.scrollIntoView({ block: "center" })); await new Promise((r) => setTimeout(r, 400)); await t.tap(); await new Promise((r) => setTimeout(r, 600)); } catch {}
  }
  const v = await page.evaluate(() => window.__v);
  console.log(
    `${label}${path} [${name}] LCP=${Math.round(v.lcp)}ms CLS=${v.cls.toFixed(3)} TBT=${Math.round(v.tbt)}ms INP~${Math.round(v.inp)}ms load=${loadMs}ms ` +
      `JS=${(js / 1024).toFixed(0)}KB img=${(img / 1024).toFixed(0)}KB media=${(media / 1024).toFixed(0)}KB total=${(total / 1024).toFixed(0)}KB req=${requests} lcpEl=${v.lcpEl.trim()}`
  );
  await page.close();
}
await browser.close();
