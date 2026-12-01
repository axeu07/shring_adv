import puppeteer from "puppeteer-core";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"] });
const page = await browser.newPage();
page.on("request", (r) => /TerrainScene|three|fiber|drei/.test(r.url()) && console.log("req", r.url().slice(-90)));
page.on("pageerror", (e) => console.log("pageerror", e.message));
await page.setViewport({ width: 1440, height: 900 });
await page.goto(process.argv[2] + "/?explorer=3d", { waitUntil: "load", timeout: 120000 });
await page.mouse.move(700, 450);
for (let k = 0; k < 40; k++) { await page.mouse.wheel({ deltaY: 120 }); await new Promise((r) => setTimeout(r, 60)); const t = await page.evaluate(() => document.getElementById("explore").getBoundingClientRect().top); if (t < 80) break; }
await new Promise((r) => setTimeout(r, 1500));
for (let i = 0; i < 6; i++) {
  await new Promise((r) => setTimeout(r, 5000));
  const s = await page.evaluate(() => ({ mode: document.getElementById("explore").dataset.explorer, ready: document.getElementById("explore").dataset.ready, canvases: document.querySelectorAll("canvas").length, wrappers: document.querySelectorAll("#explore .duration-1000").length, w2: document.querySelectorAll("#explore .duration-1000")[1]?.innerHTML.slice(0, 200), layers: [...document.querySelectorAll("#explore .absolute.inset-0")].slice(0, 3).map((e) => e.className.slice(0, 80)), search: location.search, gl: (() => { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); })() }));
  console.log(i, JSON.stringify(s));
  if (s.canvases) break;
}
await page.screenshot({ path: process.argv[3] });
await browser.close();
