import assert from "node:assert/strict";
import {chromium, webkit} from "playwright";
import {createServer} from "node:http";
import {readFile, readdir, writeFile, mkdir, copyFile} from "node:fs/promises";
import {resolve, extname} from "node:path";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";

// The CRTDisplayKit checkout beside this repository, or the one CRTDISPLAYKIT_DIR names, supplies the oracles: its
// test helpers.
const root = fileURLToPath(new URL("../../../", import.meta.url));
const web = resolve(root, "Web");
const examples = resolve(root, "docs/examples");
const displaykit = resolve(process.env.CRTDISPLAYKIT_DIR ?? resolve(root, "../CRTDisplayKit"));
const output = resolve(process.argv[2] ?? "/tmp/crt-monitor-example");
const stillImages = ["9987665.png"];
const phaseImages = ["vice-screen-2026080314334376.png", "vice-screen-2026080314331378.png"];
const animatedImages = ["262146.gif"];
const paletteImages = [
  {name: "myth.png", title: "Myth: History in the Making", width: 320, height: 200, palette: null},
  {name: "mayhem-in-monsterland.png", title: "Mayhem in Monsterland", width: 320, height: 200, palette: "iron-lord"},
  {name: "iron-lord.png", title: "Iron Lord", width: 320, height: 200, palette: "iron-lord"},
  {name: "hawkeye.png", title: "Hawkeye", width: 320, height: 200, palette: "hawkeye"},
  {name: "deadlock.png", title: "Deadlock", width: 320, height: 200, palette: null}
];
// Pictures in their own colors, which the page draws with CRT-Geom Deluxe, by element.
const screenshots = [
  {id: "metal-slug-title", name: "metal-slug-title.png", pixelAspect: "neo-geo", output: "2x"},
  {id: "metal-slug-tank", name: "metal-slug-tank.png", pixelAspect: "neo-geo", output: "2x"},
  {id: "metal-slug-boat", name: "metal-slug-boat.png", pixelAspect: "neo-geo", output: "2x"},
  {id: "zelda-title", name: "zelda-title.png", pixelAspect: "snes", output: "2x"},
  {id: "deluxe", name: "zelda-bridge.png", pixelAspect: "snes", output: "2x"},
  {id: "beast-title", name: "shadow-of-the-beast-title.png", pixelAspect: "amiga-pal", output: "2x"},
  {id: "beast-enemies", name: "shadow-of-the-beast-enemies.png", pixelAspect: "amiga-pal", output: "2x"}
];
const images = [...stillImages, ...phaseImages, ...animatedImages, ...paletteImages.map(image => image.name), ...screenshots.map(image => image.name)];
const swatches = paletteImages.flatMap(image => ["input", "normalized"].map(kind => `palettes/${image.name.slice(0, -4)}-${kind}.png`));
// The headings' charset artwork, one PNG per heading.
const headlines = (await readdir(resolve(examples, "headlines"))).filter(name => name.endsWith(".png")).map(name => "headlines/" + name);
const assets = [...images, ...swatches, ...headlines, "pan-images.js"];
await mkdir(output, {recursive: true});
function command(name, args, cwd) {
  const result = spawnSync(name, args, {cwd, encoding: "utf8"});
  assert.equal(result.status, 0, result.stdout + result.stderr);
  return result.stdout;
}
const archive = JSON.parse(command("npm", ["pack", "--json", "--pack-destination", output], web))[0];
assert.ok(archive.files.every(file => file.path === "dist/crt-monitor.js" || ["README.md", "package.json"].includes(file.path)));
const consumer = resolve(output, "consumer-" + archive.shasum.slice(0, 12));
await mkdir(resolve(consumer, "examples/palettes"), {recursive: true});
await mkdir(resolve(consumer, "examples/headlines"), {recursive: true});
await writeFile(resolve(consumer, "package.json"), JSON.stringify({private: true, type: "module"}));
command("npm", ["install", "--offline", "--ignore-scripts", "--no-audit", "--no-fund", resolve(output, archive.filename)], consumer);
for (const file of ["index.html", ...assets]) {
  await copyFile(resolve(examples, file), resolve(consumer, "examples", file));
}
command(process.execPath, ["--input-type=module", "-e", `
  import assert from 'node:assert/strict';
  import * as component from 'crt-monitor';
  assert.equal(typeof document, 'undefined');
  assert.deepEqual(Object.keys(component), ['CRTMonitorElement', 'registerCRTMonitor']);
  assert.equal(component.CRTMonitorElement, null);
  for (const entry of ['component', 'crt-monitor', 'src/crt-monitor.js', 'vendor/crtdisplaykit.js']) {
    await assert.rejects(import('crt-monitor/' + entry), {code: 'ERR_PACKAGE_PATH_NOT_EXPORTED'});
  }
`], consumer);

function serve(bundle, examples) {
  return createServer(async (request, response) => {
    try {
      const path = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
      if (request.method !== "GET" || path.includes("..")) throw Error("invalid path");
      let file;
      if (path === "/crt-monitor/assets/crt-monitor.js") file = bundle;
      else if (path === "/crt-monitor/style.css") file = resolve(root, "docs/style.css");
      else if (path.startsWith("/Web/src/internal/") || path === "/Web/vendor/crtdisplaykit.js" || path === "/Web/test/api.js") file = resolve(root, path.slice(1));
      else if (path.startsWith("/CRTDisplayKit/JavaScript/src/internal/") || path === "/CRTDisplayKit/JavaScript/test/api.js") file = resolve(displaykit, path.slice("/CRTDisplayKit/".length));
      else if (path === "/crt-monitor/examples/" || path === "/crt-monitor/examples/index.html") file = resolve(examples, "index.html");
      else if (assets.some(name => path === "/crt-monitor/examples/" + name)) file = resolve(examples, path.slice("/crt-monitor/examples/".length));
      else throw Error("unavailable");
      const type = {".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".gif": "image/gif", ".svg": "image/svg+xml"}[extname(file)];
      response.writeHead(200, {"Content-Type": type, "Cache-Control": "no-store"});
      response.end(await readFile(file));
    } catch { response.writeHead(404); response.end("Not found"); }
  });
}
const servers = [
  serve(resolve(root, "docs/assets/crt-monitor.js"), examples),
  serve(resolve(consumer, "node_modules/crt-monitor/dist/crt-monitor.js"), resolve(consumer, "examples"))
];
const report = {status: "running", runs: []};
try {
  for (const server of servers) await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  for (const [engine, launcher] of [["chromium", chromium], ["webkit", webkit]]) {
    const browser = await launcher.launch(engine === "chromium" ? {headless: true, channel: "chromium"} : {headless: true});
    try {
      for (const density of [1, 2]) {
        const variants = [];
        for (const [index, server] of servers.entries()) {
          const variant = index === 0 ? "checkout" : "installed";
          const origin = "http://127.0.0.1:" + server.address().port;
          const context = await browser.newContext({viewport: {width: 1280, height: 900}, deviceScaleFactor: density});
          try {
            const page = await context.newPage(), errors = [], runtimeRequests = [];
            page.on("request", request => {
              const url = new URL(request.url());
              if (["http:", "https:"].includes(url.protocol) && !url.pathname.startsWith("/crt-monitor/examples/")) runtimeRequests.push(url.pathname);
            });
            page.on("pageerror", error => errors.push(String(error)));
            page.on("response", response => { if (response.status() >= 400) errors.push(response.status() + " " + response.url()); });
            await page.route("**/*", route => route.request().url().startsWith(origin + "/") || route.request().url().startsWith("blob:") ? route.continue() : route.abort());
            await page.goto(origin + "/crt-monitor/examples/");
            await page.waitForFunction(() => [...document.querySelectorAll("crt-monitor")].every(element => element.state.status === "ready"));
            assert.deepEqual(runtimeRequests, ["/crt-monitor/style.css", "/crt-monitor/assets/crt-monitor.js"], "The example must load only the self-contained bundle before test oracles");
            const inputs = await page.evaluate(() => [...document.querySelectorAll("main > section:not(.comparison-section)")].map(example => {
              const sections = [...example.querySelectorAll(":scope > section")];
              const output = sections.find(section => section.querySelector("h3")?.textContent === "Output");
              const inputs = sections.slice(0, sections.indexOf(output));
              const layout = output.querySelector(".example-layout");
              if (!inputs.length || !inputs.every(input => input.querySelector("h3")?.textContent.startsWith("RGB input"))) throw Error("Expected input sections before Output");
              if (!layout.querySelector(":scope > .example-code pre code") || inputs.some(input => input.querySelector("pre")) || !output.querySelector("crt-monitor")) throw Error("Code must follow the output images");
              return inputs.flatMap(input => [...input.querySelectorAll("img")]).map(image => {
                if (!image.complete || image.naturalWidth !== Number(image.getAttribute("width")) || image.naturalHeight !== Number(image.getAttribute("height"))) throw Error("Input PNG failed to load");
                return image.getAttribute("src");
              });
            }));
            assert.deepEqual(inputs, [
              ["9987665.png"], phaseImages, animatedImages
            ]);
            // Compares an element CRT-Geom Deluxe draws a picture in its own colors with the CPU renderer: readback
            // exactly, and the canvas's device pixels exactly or, drawn with WebGL, within the tolerance.
            await page.evaluate(() => {
              window.expectOwnColors = async (element, name) => {
                const api = await import("/Web/test/api.js");
                const sha256 = async bytes => [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map(value => value.toString(16).padStart(2, "0")).join("");
                const picture = (await api.decodePNG(await (await fetch(name)).blob())).image;
                const settings = api.controllerSettings(element.settings), display = element.state.display;
                const pixelAspect = api.pixelAspectValue(element.pixelAspect);
                const deviceScale = devicePixelRatio > 1 ? Math.round(devicePixelRatio) : 1;
                if (display.pictureKind !== "rgb" || display.renderer !== "crt-geom-deluxe") throw Error(name + " must be a picture in its own colors drawn with CRT-Geom Deluxe");
                const values = api.crtGeomDeluxeSettings(settings);
                const {width, height} = api.outputGeometry(element.output, picture, element.aspectCorrection, pixelAspect);
                const expected = api.renderCRTGeomDeluxe(picture, values, width, height);
                const device = deviceScale === 1 ? expected : api.renderCRTGeomDeluxe(picture, values, width * deviceScale, height * deviceScale);
                device.within = difference => display.accelerated ? api.withinCRTGeomDeluxeTolerance(difference, values) : difference.maximum === 0;
                const actual = element.readback();
                if (actual.width !== expected.width || actual.height !== expected.height || actual.rgba.some((value, i) => value !== expected.rgba[i])) throw Error(name + " readback differs from the CPU renderer");
                const canvas = element.canvas;
                if (canvas.width !== device.width || canvas.height !== device.height) throw Error(name + " canvas dimensions");
                const difference = api.crtGeomDeluxeDifference(device.rgba, canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data);
                if (!device.within(difference)) throw Error(name + " canvas differs from the CPU renderer: " + JSON.stringify(difference));
                return {name, renderer: display.renderer, width: actual.width, height: actual.height, sha256: await sha256(actual.rgba)};
              };
            });
            const ownColors = await page.evaluate(async screenshots => {
              const frames = [];
              for (const {id, name, pixelAspect, output} of screenshots) {
                const element = document.querySelector("#" + id);
                await element.ready;
                if (element.pixelAspect !== pixelAspect || element.output !== output || element.renderer !== "crt-geom-deluxe") throw Error(id + " must draw with CRT-Geom Deluxe at its output and pixel aspect");
                frames.push(await window.expectOwnColors(element, name));
              }
              return frames;
            }, screenshots);
            assert.deepEqual(ownColors.map(frame => [frame.width, frame.height]), [[655, 448], [655, 448], [655, 448], [586, 448], [586, 448], [666, 400], [666, 400]],
              "Neo Geo, SNES, and PAL Amiga screenshots must retain their corrected 2x render dimensions");
            // Every example names its renderer, and its C64 input where the source is one still image.
            assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll("crt-monitor")].filter(element => {
              const {pictureKind, hasC64Colors} = element.state.display, screenshot = Boolean(element.closest("#screenshots .comparison-images"));
              return element.getAttribute("renderer") !== (screenshot ? "crt-geom-deluxe" : "vice") || pictureKind !== (screenshot ? "rgb" : "c64") ||
                hasC64Colors !== (screenshot ? null : true) || element.hasAttribute("input") !== (!screenshot && element.hasAttribute("src"));
            }).map(element => element.id || element.src)), []);
            const paletteComparison = await page.evaluate(async images => {
              const api = await import("/Web/test/api.js");
              const section = document.querySelectorAll("main > section")[3];
              if (section.id !== "palette-comparison") throw Error("Palette comparison must follow the other C64 examples");
              const rows = [...section.querySelectorAll(".comparison-images")];
              if (rows.length !== images.length) throw Error("Expected one row per palette image");
              const frames = [];
              for (const [index, image] of images.entries()) {
                const row = rows[index], input = row.children[0].querySelector("img"), normalized = row.children[1].querySelector("crt-monitor");
                if (row.closest("tbody").querySelector("th").textContent !== image.title || input.getAttribute("src") !== image.name || normalized.getAttribute("src") !== image.name) throw Error("Palette row source/title mismatch");
                if (!input.complete || input.naturalWidth !== image.width || input.naturalHeight !== image.height) throw Error("Palette input failed to load");
                const bounds = input.getBoundingClientRect();
                if (bounds.width !== image.width * 1.5 || bounds.height !== image.height * 1.5) throw Error("Palette input must display at 150%");
                const prepared = await api.preparePNG(await (await fetch(image.name)).blob());
                if (prepared.sourcePaletteRecognition.kind !== (image.palette ? "known" : "inferred") || (image.palette && !prepared.sourcePaletteRecognition.paletteIDs.includes(image.palette))) throw Error("Unexpected palette recognition for " + image.name);
                await normalized.ready;
                if (normalized.mode !== "display" || normalized.output !== "2x" || normalized.state.display.animating || JSON.stringify(normalized.settings) !== JSON.stringify(api.DEFAULT_COMPONENT_SETTINGS)) throw Error("Normalized column must use default CRT rendering at 2x");
                const reference = ({
                  render(image, options) {
                    this.frame = api.renderVICE(image, {
                      settings: api.DEFAULT_VICE_SETTINGS,
                      chipRevision: "vicii-normal",
                      aspectCorrection: true,
                      ...options
                    });
                  },
                  readback() { return this.frame; },
                  dispose() {}
                });
                try {
                  reference.render(prepared.accept().indexedImage, {output: "2x"});
                  const expected = reference.readback(), normalizedFrame = normalized.readback();
                  const normalizedBounds = normalized.canvas.getBoundingClientRect();
                  if (normalizedFrame.width !== expected.width || normalizedFrame.height !== expected.height || normalizedBounds.width !== expected.width * 0.75 || normalizedBounds.height !== expected.height * 0.75) throw Error("Normalized column must retain corrected 2x render dimensions at 150% presentation size");
                  if (normalizedFrame.rgba.length !== expected.rgba.length || normalizedFrame.rgba.some((value, i) => value !== expected.rgba[i])) throw Error("Normalized column differs from default CRT rendering");
                  const normalizedHash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", normalizedFrame.rgba))].map(value => value.toString(16).padStart(2, "0")).join("");
                  frames.push({name: image.name, palette: image.palette, width: normalizedFrame.width, height: normalizedFrame.height, sha256: normalizedHash});
                } finally { reference.dispose(); }
              }
              return frames;
            }, paletteImages);
            const frames = await page.evaluate(async names => {
              const api = await import("/Web/test/api.js");
              const element = document.querySelector("#single-image");
              await element.ready;
              const canvases = [element.canvas];
              const outputs = ["2x"];
              const frames = [];
              for (const [index, name] of names.entries()) {
                const prepared = await api.preparePNG(await (await fetch(name)).blob());
                const reference = ({
                  render(image, options) {
                    this.frame = api.renderVICE(image, {
                      settings: api.DEFAULT_VICE_SETTINGS,
                      chipRevision: "vicii-normal",
                      aspectCorrection: true,
                      ...options
                    });
                  },
                  readback() { return this.frame; },
                  dispose() {}
                });
                try {
                  const deviceScale = devicePixelRatio > 1 ? Math.round(devicePixelRatio) : 1;
                  reference.render(prepared.accept().indexedImage, {output: outputs[index], deviceScale});
                  const expected = reference.readback(), canvas = canvases[index];
                  if (canvas.width !== expected.width || canvas.height !== expected.height) throw Error(name + " dimensions");
                  const actual = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
                  if (actual.length !== expected.rgba.length || actual.some((value, i) => value !== expected.rgba[i])) throw Error(name + " pixels differ from direct rendering");
                  const sha256 = [...new Uint8Array(await crypto.subtle.digest("SHA-256", actual))].map(value => value.toString(16).padStart(2, "0")).join("");
                  frames.push({name, width: canvas.width, height: canvas.height, sha256});
                } finally { reference.dispose(); }
              }
              return frames;
            }, stillImages);
            assert.equal(frames.length, 1);
            // A drag pans the page's crop without activating the component's inspector.
            for (const viewport of [page.locator("#screenshots .pan-image").first(), page.locator("#deluxe button.artwork")]) {
              await viewport.scrollIntoViewIfNeeded();
              await viewport.evaluate(element => {
                element.scrollLeft = (element.scrollWidth - element.clientWidth) / 2;
                element.scrollTop = (element.scrollHeight - element.clientHeight) / 2;
              });
              const bounds = await viewport.boundingBox();
              const before = await viewport.evaluate(element => [element.scrollLeft, element.scrollTop]);
              await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
              await page.mouse.down();
              await page.mouse.move(bounds.x + bounds.width / 2 + 40, bounds.y + bounds.height / 2 + 30, {steps: 6});
              await page.mouse.up();
              assert.ok(await viewport.evaluate((element, before) => Math.abs(element.scrollLeft - before[0] + 40) < 2 && Math.abs(element.scrollTop - before[1] + 30) < 2 && element.getAttribute("aria-expanded") !== "true" && !element.hasAttribute("data-dragging"), before), "Dragging must pan the crop without opening CRT controls");
              await viewport.focus();
              await viewport.press("Home");
              await viewport.press("ArrowRight");
              assert.ok(await viewport.evaluate(element => element.scrollLeft >= 31 && element.scrollTop === 0), "Cropped images must support keyboard panning");
            }
            assert.ok(await page.locator("#screenshots .comparison-images").evaluateAll(rows => rows.every(row => {
              const input = row.querySelector(".pan-image"), output = row.querySelector("crt-monitor").shadowRoot.querySelector('[part~="artwork"]');
              const ratio = element => [element.scrollLeft / (element.scrollWidth - element.clientWidth), element.scrollTop / (element.scrollHeight - element.clientHeight)];
              return ratio(input).every((value, index) => Math.abs(value - ratio(output)[index]) < .02);
            })), "Input and CRT crops must follow the same relative position after mouse and keyboard panning");
            const inspectors = [];
            assert.equal(await page.locator("main form").count(), 0, "Standalone control forms are removed");
            // Every example has an inspector; the headlines are decorative.
            assert.ok(await page.locator("crt-monitor:not(.headline *)").evaluateAll(elements => elements.every(element => element.hasAttribute("inspector"))));
            for (const [id, key, initial] of [["single-image", "viceBrightness", 100], ["deluxe", "crtGeomDeluxeBrightness", 1]]) {
              const element = page.locator("#" + id);
              const trigger = element.locator("button.artwork");
              await trigger.click();
              assert.equal(await trigger.getAttribute("aria-expanded"), "true");
              const before = await element.evaluate(element => Array.from(element.readback().rgba));
              const slider = element.getByLabel("Brightness", {exact: true});
              await slider.focus();
              await slider.press("ArrowRight");
              await element.evaluate(async element => { await element.ready; });
              assert.ok(await element.evaluate((element, key) => element[key], key) > initial);
              const after = await element.evaluate(element => Array.from(element.readback().rgba));
              assert.notDeepEqual(after, before, "Inspector brightness must change rendered pixels");
              await element.getByRole("button", {name: "Reset", exact: true}).click();
              await element.evaluate(async element => { await element.ready; });
              assert.equal(await element.evaluate((element, key) => element[key], key), initial);
              assert.deepEqual(await element.evaluate(element => Array.from(element.readback().rgba)), before, "Inspector Reset restores the original rendering");
              await element.getByRole("button", {name: "Close inspector"}).click();
              assert.equal(await trigger.getAttribute("aria-expanded"), "false");
              inspectors.push({id, key, reset: true});
            }
            const laced = await page.evaluate(async names => {
              const api = await import("/Web/test/api.js");
              const element = document.querySelector("#laced");
              const [phaseA, phaseB] = await Promise.all(names.map(async name => api.preparePNG(await (await fetch(name)).blob())));
              const role = api.evenColumnPhaseIndex(phaseA.sourceImage, phaseB.sourceImage);
              if (role === null) throw Error("Laced alignment is inconclusive");
              const accepted = api.prepareRelatedPhases({phaseA, phaseB, evenColumnPhase: role === 0 ? "phaseA" : "phaseB"}).accept();
              const expected = {};
              for (const phase of ["phaseA", "phaseB"]) {
                const renderer = ({
                  render(image, options) {
                    this.frame = api.renderVICE(image, {
                      settings: api.DEFAULT_VICE_SETTINGS,
                      chipRevision: "vicii-normal",
                      aspectCorrection: true,
                      ...options
                    });
                  },
                  readback() { return this.frame; },
                  dispose() {}
                });
                try {
                  renderer.render(accepted[phase].indexedImage, {output: "2x", deviceScale: devicePixelRatio > 1 ? Math.round(devicePixelRatio) : 1});
                  expected[phase] = renderer.readback();
                } finally { renderer.dispose(); }
              }
              const controller = element.state.display;
              if (controller.sourceKind !== "related" || !controller.animating || controller.phaseDurationMilliseconds !== 20) throw Error("Laced playback is inactive");
              const observed = await new Promise((resolve, reject) => {
                const observed = {};
                const finish = error => {
                  clearTimeout(timeout);
                  element.removeEventListener("render", onRender);
                  error ? reject(error) : resolve(observed);
                };
                const onRender = event => {
                  if (event.detail.reason !== "phase") return;
                  try {
                    const phase = event.detail.state.phase, reference = expected[phase];
                    const canvas = element.canvas;
                    if (canvas.width !== reference.width || canvas.height !== reference.height) throw Error(phase + " dimensions differ");
                    const actual = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
                    if (actual.some((value, i) => value !== reference.rgba[i])) throw Error(phase + " pixels differ from direct rendering");
                    observed[phase] = new Uint8Array(actual);
                    if (observed.phaseA && observed.phaseB) finish();
                  } catch (error) { finish(error); }
                };
                const timeout = setTimeout(() => finish(Error("Both laced phases did not play")), 5000);
                element.addEventListener("render", onRender);
              });
              const phases = [];
              for (const phase of ["phaseA", "phaseB"]) {
                const sha256 = [...new Uint8Array(await crypto.subtle.digest("SHA-256", observed[phase]))].map(value => value.toString(16).padStart(2, "0")).join("");
                phases.push({phase, width: expected[phase].width, height: expected[phase].height, sha256});
              }
              if (phases[0].sha256 === phases[1].sha256) throw Error("Laced phases are identical");
              const intent = api.renderPixels(accepted.intent.indexedImage, {
                palette: api.createVICEPalette(api.viceResourceSettings(api.DEFAULT_VICE_SETTINGS, "vicii-normal")),
                ...api.viceOutputDimensions("2x", accepted.intent.indexedImage, false),
                transparentPixels: accepted.intent.transparentPixelMask});
              const intentHash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", intent.rgba))].map(value => value.toString(16).padStart(2, "0")).join("");
              return {evenColumnPhase: accepted.evenColumnPhase, phases, intent: {width: intent.width, height: intent.height, sha256: intentHash}};
            }, phaseImages);
            const intent = await page.evaluate(async () => {
              const element = document.querySelector("#intent"), canvas = element.canvas;
              const rgba = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
              const sha256 = [...new Uint8Array(await crypto.subtle.digest("SHA-256", rgba))].map(value => value.toString(16).padStart(2, "0")).join("");
              if (element.mode !== "pixels" || element.aspectCorrection !== false || element.state.display.animating) throw Error("Intent view must be static square pixels");
              return {width: canvas.width, height: canvas.height, sha256};
            });
            assert.deepEqual(intent, laced.intent, "Reconstructed component must show exact intent with the default VICE palette");
            assert.ok(await page.evaluate(() => {
              const canvas = document.querySelector("#intent").canvas, bounds = canvas.getBoundingClientRect();
              return bounds.width <= 640 && Math.abs(bounds.width / bounds.height - canvas.width / canvas.height) < 0.01 && getComputedStyle(canvas).imageRendering === "pixelated";
            }), "Intent must display at 2x with crisp square pixels");
            assert.ok(await page.evaluate(() => document.querySelector("#laced").state.display.animating), "Laced playback must continue alongside intent");
            // The animated GIF plays its frames through VICE, each exactly as VICE renders it on the CPU.
            const animated = await page.evaluate(async name => {
              const api = await import("/Web/test/api.js");
              const element = document.querySelector("#animated"), display = element.state.display;
              if (display.sourceKind !== "animation" || display.frameCount !== 12 || !display.animating || display.ended !== false) throw Error("The animated GIF must play");
              const animation = await api.prepareGIFAnimation(await (await fetch(name)).blob(), {kind: "c64"});
              const expected = index => api.renderVICE(animation.frames[index].picture.preparedImport.accept().indexedImage, {
                settings: api.DEFAULT_VICE_SETTINGS, chipRevision: "vicii-normal", aspectCorrection: true, output: "2x",
                deviceScale: devicePixelRatio > 1 ? Math.round(devicePixelRatio) : 1});
              const observed = await new Promise((resolve, reject) => {
                const observed = [];
                const finish = error => {
                  clearTimeout(timeout);
                  element.removeEventListener("render", onRender);
                  error ? reject(error) : resolve(observed);
                };
                const onRender = event => {
                  if (event.detail.reason !== "frame") return;
                  try {
                    const canvas = element.canvas, index = event.detail.state.frameIndex;
                    const actual = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data, reference = expected(index);
                    if (canvas.width !== reference.width || canvas.height !== reference.height) throw Error("Frame " + index + " dimensions differ");
                    if (actual.some((value, i) => value !== reference.rgba[i])) throw Error("Frame " + index + " pixels differ from direct rendering");
                    observed.push(index);
                    if (observed.length === 2) finish();
                  } catch (error) { finish(error); }
                };
                const timeout = setTimeout(() => finish(Error("The animated GIF did not advance two frames")), 5000);
                element.addEventListener("render", onRender);
              });
              return {frameCount: animation.frames.length, durations: [...new Set(animation.frames.map(frame => frame.durationMilliseconds))], observed};
            }, animatedImages[0]);
            assert.deepEqual(animated.durations, [1000], "Every frame of the example shows for a second");
            assert.equal((animated.observed[0] + 1) % animated.frameCount, animated.observed[1], "The animated GIF plays its frames in order");
            assert.equal(await page.locator("section pre code").count(), 5);
            assert.deepEqual(await page.locator("main > section > h2").allTextContents(), [
              "C64 artwork", "Interlaced C64 artwork", "Animated C64 artwork", "C64 palette normalization", "Arcade and 16-bit artwork"
            ]);
            assert.ok(await page.locator("#laced").getAttribute("src-a"));
            assert.ok(await page.locator("#laced").getAttribute("src-b"));
            assert.ok(await page.locator(".example-layout").evaluateAll(layouts => layouts.length === 4 && layouts.every(layout => {
              const images = layout.querySelector("crt-monitor").canvas.getBoundingClientRect();
              const code = layout.querySelector("pre").getBoundingClientRect();
              return (layout.classList.contains("code-first") ? code.bottom <= images.top : code.top >= images.bottom) && Math.abs(code.left - images.left) < 1;
            })), "Code examples must follow their specified order on desktop");
            if (index === 0 && density === 1) await page.screenshot({path: resolve(output, engine + "-desktop.png"), fullPage: true});
            await page.setViewportSize({width: 390, height: 844});
            assert.ok(await page.locator(".example-layout").evaluateAll(layouts => layouts.every(layout => {
              const images = layout.querySelector(":scope > .example-images").getBoundingClientRect();
              const code = layout.querySelector(":scope > .example-code").getBoundingClientRect();
              return (layout.classList.contains("code-first") ? code.bottom <= images.top : code.top >= images.bottom) && Math.abs(code.left - images.left) < 1;
            })), "Code examples must retain their specified order on mobile");
            assert.ok(await page.locator(".comparison-section").evaluateAll(sections => sections.every(section => {
              const scroller = section.querySelector(".comparison-examples");
              const rows = [...scroller.querySelectorAll(".comparison-images")];
              return scroller.scrollWidth > scroller.clientWidth && rows.every(row => {
                const input = row.querySelector("td img"), display = row.querySelector("crt-monitor");
                const inputWidth = input.getBoundingClientRect().width, outputWidth = display.canvas.getBoundingClientRect().width;
                const swatches = [...row.querySelectorAll("td p img")];
                if (section.id === "screenshots") {
                  const viewport = input.parentElement, artwork = display.shadowRoot.querySelector('[part~="artwork"]');
                  return viewport.hasAttribute("data-pan-ready") && artwork.hasAttribute("data-pan-ready") && Math.abs(inputWidth - input.naturalWidth * 2.5) < 1 && Math.abs(outputWidth - display.readback().width * 1.25) < 1 && Math.abs(viewport.clientWidth - inputWidth * .6) < 1 && Math.abs(artwork.clientWidth - outputWidth * .6) < 1 && Math.abs(viewport.clientHeight - input.naturalHeight * 1.5) < 1 && Math.abs(artwork.clientHeight - display.readback().height * .75) < 1;
                }
                return Math.abs(inputWidth - input.naturalWidth * 1.5) < 1 && Math.abs(outputWidth - display.readback().width * 0.75) < 1 && swatches.length === 2 && swatches.every(image => {
                  const {width, height} = image.getBoundingClientRect();
                  const colorCount = image.naturalWidth / image.naturalHeight;
                  return colorCount > 0 && height === 15 && width === colorCount * height;
                });
              });
            })), "Comparison tables must scroll on mobile, retain their presentation and crop sizes, and show 15px square color swatches");
            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "Mobile page overflows horizontally");
            assert.ok(await page.evaluate(() => {
              const canvas = document.querySelector("#intent").canvas, bounds = canvas.getBoundingClientRect();
              return document.documentElement.scrollWidth <= innerWidth && bounds.width <= innerWidth && Math.abs(bounds.width / bounds.height - canvas.width / canvas.height) < 0.01;
            }), "2x intent must fit mobile screens without distorting pixels");
            if (index === 0 && density === 1) await page.screenshot({path: resolve(output, engine + "-mobile.png"), fullPage: true});
            assert.deepEqual(errors, []);
            variants.push({paletteComparison, frames, inspectors, laced, ownColors});
            report.runs.push({engine, version: browser.version(), density, variant, paletteComparison, frames, inspectors, laced, ownColors});
            console.log(`${engine} DPR ${density} ${variant}: ${paletteImages.length} palette rows and ${screenshots.length} screenshots as the CPU draws them; inspectors/reset and desktop/mobile layout passed`);
          } finally { await context.close(); }
        }
        assert.deepEqual(variants[0], variants[1], "Installed example differs from checkout");
      }
    } finally { await browser.close(); }
  }
  report.status = "passed";
} catch (error) {
  report.status = "failed";
  report.error = String(error.stack ?? error);
  process.exitCode = 1;
} finally {
  for (const server of servers) if (server.listening) await new Promise(resolve => server.close(resolve));
  await writeFile(resolve(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
}
