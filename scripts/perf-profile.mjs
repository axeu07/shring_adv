// Dev QA: CPU profile (self time by function) for page load or an idle window.
//   node scripts/perf-profile.mjs <baseUrl> <load|idle> [mobile|desktop]
import puppeteer from "puppeteer-core";

const [, , base, phase = "idle", profile = "mobile"] = process.argv;
const browser = await puppeteer.launch({ executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage();
const cdp = await page.createCDPSession();
const mobile = profile === "mobile";
await cdp.send("Emulation.setCPUThrottlingRate", { rate: mobile ? 4 : 1 });
await page.setViewport(mobile ? { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { width: 1440, height: 900 });
await cdp.send("Profiler.enable");
await cdp.send("Profiler.setSamplingInterval", { interval: 200 });
if (phase === "load") await cdp.send("Profiler.start");
await page.goto(base + "/", { waitUntil: "load" });
if (phase === "load") await new Promise((r) => setTimeout(r, 3000));
else { await new Promise((r) => setTimeout(r, 6000)); await cdp.send("Profiler.start"); await new Promise((r) => setTimeout(r, 4000)); }
const { profile: prof } = await cdp.send("Profiler.stop");
const byId = new Map(prof.nodes.map((n) => [n.id, n]));
const self = new Map();
const dt = prof.timeDeltas;
prof.samples.forEach((id, i) => {
  const n = byId.get(id);
  const f = n.callFrame;
  const key = `${f.functionName || "(anon)"} ${f.url.split("/").pop()}:${f.lineNumber}`;
  self.set(key, (self.get(key) || 0) + (dt[i] || 0) / 1000);
});
const top = [...self.entries()].filter(([k]) => !/\(idle\)|\(program\)/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 22);
for (const [k, ms] of top) console.log(ms.toFixed(0).padStart(6), "ms ", k);
await browser.close();
