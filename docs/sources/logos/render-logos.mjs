// Draws the logos of this repository's README.md and CRTDisplayKit's with VICE, from the artwork make-logo.py writes.
// The website's <crt-monitor> renders them at 2x on a ratio-2 display, in the Chromium of Web/Verification/Runner.
// CRTDisplayKit's go to the checkout beside this repository, or the one CRTDISPLAYKIT_DIR names.
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const { chromium } = createRequire(resolve(root, "Web/Verification/Runner/package.json"))("playwright");
const displaykit = resolve(process.env.CRTDISPLAYKIT_DIR ?? resolve(root, "../CRTDisplayKit"));

const LOGOS = [
  ["docs/assets/logos/crt-monitor-logo.png", root, "docs/assets/logos/crt-monitor-logo-vice.png"],
  ["docs/sources/logos/crt-monitor-logo-light.png", root, "docs/assets/logos/crt-monitor-logo-vice-light.png"],
  ["docs/sources/logos/crtdisplaykit-logo.png", displaykit, "docs/crtdisplaykit-logo-vice.png"],
  ["docs/sources/logos/crtdisplaykit-logo-light.png", displaykit, "docs/crtdisplaykit-logo-vice-light.png"],
];

// VICE darkens the last pixel of a frame, which shows on white, so the artwork is drawn with this many more rows of its
// background, which the screenshot leaves out.
const ROOM = 2;

// Runs in the page, and returns the logo's size in CSS pixels. VICE can leave a frame's outermost columns clear; the
// page behind them has the artwork's background.
async function show({ base64, room }) {
  const artwork = new Image();
  artwork.src = "data:image/png;base64," + base64;
  await artwork.decode();
  const { naturalWidth: width, naturalHeight: height } = artwork;
  const canvas = new OffscreenCanvas(width, height + room);
  const context = canvas.getContext("2d");
  context.drawImage(artwork, 0, 0);
  const background = `rgb(${context.getImageData(0, 0, 1, 1).data.slice(0, 3).join()})`;
  context.fillStyle = background;
  context.fillRect(0, height, width, room);

  const element = document.createElement("crt-monitor");
  Object.assign(element, { renderer: "vice", input: "c64", output: "2x" });
  document.body.style.cssText = `margin: 0; background: ${background}`;
  document.body.replaceChildren(element);
  element.image = { width, height: height + room, rgba: context.getImageData(0, 0, width, height + room).data };
  await element.ready;
  return { width: element.frameSize.width, height: element.frameSize.height * height / (height + room) };
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ deviceScaleFactor: 2 });
  await page.addScriptTag({ type: "module", path: resolve(root, "docs/assets/crt-monitor.js") });
  await page.evaluate(() => customElements.whenDefined("crt-monitor").then(() => {}));
  for (const [artwork, repository, path] of LOGOS) {
    if (!existsSync(repository)) {
      console.log(`${path} skipped: no CRTDisplayKit checkout at ${repository}`);
      continue;
    }
    const base64 = (await readFile(resolve(root, artwork))).toString("base64");
    const size = await page.evaluate(show, { base64, room: ROOM });
    await page.screenshot({ path: resolve(repository, path), clip: { x: 0, y: 0, ...size } });
    console.log(`${resolve(repository, path)}  shown ${size.width}x${size.height}, twice that in pixels`);
  }
} finally {
  await browser.close();
}
