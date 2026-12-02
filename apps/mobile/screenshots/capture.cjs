// App Store screenshots from a screenshot-mode web export, via headless Chromium (Playwright).
//
//   cd apps/mobile
//   EXPO_PUBLIC_ZION_SCREENSHOTS=1 npx expo export --platform web --output-dir dist-screenshots
//   NODE_PATH=<dir with playwright>/node_modules node screenshots/capture.cjs
//   (or `npm run screenshots`, with playwright resolvable)
//
// Writes ../../store-assets/screenshots-<version>/{iphone,ipad,play-phone}/NN-name.png at the
// stores' required sizes. Never deploy a build made with EXPO_PUBLIC_ZION_SCREENSHOTS.
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");
const { version } = require("../package.json");

const DIST = path.join(__dirname, "..", process.env.DIST || "dist-screenshots");
const OUT = process.env.OUT || path.join(__dirname, "..", "..", "..", "store-assets", `screenshots-${version}`);

// Store slots (points × scale = pixels). DEVICES=iphone,play-phone limits the run.
const ALL_DEVICES = [
  { name: "iphone", width: 393, height: 852, scale: 3 }, // App Store iPhone 6.3": 1179 × 2556
  { name: "ipad", width: 1032, height: 1376, scale: 2 }, // App Store iPad 13": 2064 × 2752
  { name: "play-phone", width: 360, height: 640, scale: 3 }, // Google Play phone, 9:16: 1080 × 1920
];
const only = (process.env.DEVICES || "").split(",").map((d) => d.trim()).filter(Boolean);
const DEVICES = only.length ? ALL_DEVICES.filter((d) => only.includes(d.name)) : ALL_DEVICES;

// [file name, route]
const SHOTS = [
  ["01-home", "/"],
  ["02-devotional", "/devotional"],
  ["03-bible", "/bible"],
  ["04-grow", "/grow"],
  ["05-sermons", "/sermons"],
  ["06-play", "/play"],
  ["07-leaderboard", "/leaderboard"],
  ["08-community", "/community"],
];

function dayKey(offset) {
  const d = new Date();
  d.setDate(d.getDate() - offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// Local progress for the demo member (keys from src/lib/storage.ts, streaks.ts).
function demoStorage() {
  const completions = {};
  for (let i = 1; i <= 20; i++) {
    completions[dayKey(i)] = i <= 6 ? { devotional: true, bible: true, prayer: true } : { devotional: true, bible: i % 4 !== 0, prayer: i % 3 !== 0 };
  }
  completions[dayKey(0)] = { devotional: true, prayer: true };
  const habit = (current, best) => ({ current, best, lastDay: dayKey(0) });
  const d = new Date();
  const monthKey = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}`;
  return {
    "zion.onboarded": true,
    "zion.profile": { id: "demo", name: "Grace", photo: null },
    "zion.points": 860,
    "zion.monthPoints": { [monthKey]: 860 },
    "zion.completions": completions,
    "zion.streaks": {
      current: 21, best: 34, lastDay: dayKey(0), totalDays: 96,
      perHabit: { devotional: habit(21, 34), prayer: habit(14, 22), bible: habit(3, 12) },
    },
    "zion.gameHigh": 9,
  };
}

// Static server for the web export (single-page output: unknown paths -> index.html).
function serve() {
  const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
    ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".ttf": "font/ttf", ".ico": "image/x-icon" };
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split("?")[0]);
    for (const c of [url, `${url}.html`, path.join(url, "index.html"), "/index.html"]) {
      const file = path.join(DIST, path.normalize(c));
      if (file.startsWith(DIST) && fs.existsSync(file) && fs.statSync(file).isFile()) {
        res.writeHead(200, { "content-type": types[path.extname(file)] || "application/octet-stream" });
        return fs.createReadStream(file).pipe(res);
      }
    }
    res.writeHead(404).end();
  });
  return new Promise((resolve) => server.listen(0, () => resolve(server)));
}

(async () => {
  if (!fs.existsSync(path.join(DIST, "index.html"))) {
    throw new Error(`No ${path.basename(DIST)}/ — run EXPO_PUBLIC_ZION_SCREENSHOTS=1 npx expo export --platform web --output-dir dist-screenshots first.`);
  }
  const server = await serve();
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  const seed = Object.entries(demoStorage()).map(([k, v]) => [k, JSON.stringify(v)]);

  for (const device of DEVICES) {
    const dir = path.join(OUT, device.name);
    fs.mkdirSync(dir, { recursive: true });
    const context = await browser.newContext({
      viewport: { width: device.width, height: device.height },
      deviceScaleFactor: device.scale,
      isMobile: true,
      hasTouch: true,
    });
    await context.addInitScript((entries) => { for (const [k, v] of entries) localStorage.setItem(k, v); }, seed);
    const page = await context.newPage();
    page.on("pageerror", (e) => console.warn(`[${device.name}] pageerror:`, e.message));

    for (const [name, route] of SHOTS) {
      await page.goto(base + route, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(3000); // content fetch + entrance animations
      const file = path.join(dir, `${name}.png`);
      await page.screenshot({ path: file });
      console.log("saved", path.relative(process.cwd(), file));
    }
    await context.close();
  }
  await browser.close();
  server.close();
})().catch((e) => { console.error(e); process.exit(1); });
