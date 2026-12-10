// Renders feature-graphic.html to the Google Play feature graphic (1024×500 PNG, no alpha).
//   NODE_PATH=<dir with playwright>/node_modules node screenshots/feature-graphic.cjs
const path = require("node:path");
const { chromium } = require("playwright");
const { version } = require("../package.json");

(async () => {
  const out = path.join(__dirname, "..", "..", "..", "store-assets", `screenshots-${version}`, "play-feature-graphic.png");
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1024, height: 500 } });
  await page.goto("file://" + path.join(__dirname, "feature-graphic.html"), { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: out, omitBackground: false });
  await browser.close();
  console.log("saved", out);
})().catch((e) => { console.error(e); process.exit(1); });
