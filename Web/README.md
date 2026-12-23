# CRT Monitor For The Web

`<crt-monitor>` shows pixel art on an emulated CRT on a webpage. C64 art maps to the C64's sixteen color indices and renders by default with the PAL CRT emulation of [VICE](https://vice-emu.sourceforge.io/) 3.10. Any other picture renders in its own colors, at the pixel aspect of the machine it came from, by default with MAME 0.289's CRT-Geom Deluxe preset. Either renderer draws both, and attributes name the renderer, the colors, and the pixel aspect when you know what a picture is. The element supports still images, animated GIFs, laced playback of C64 art, reconstructed pixels, picture controls, and an optional inspector. It is built on the JavaScript engine of [CRTDisplayKit](https://github.com/angelday/CRTDisplayKit).

`crt-monitor.js` is a minified, self-contained ES module. Rendering, palette data, image loading, and playback are included; there are no additional runtime libraries or palette files to load. Your artwork stays separate.

## Quick Start

Load a version of the element from the project's website, where a versioned file never changes:

```html
<crt-monitor src="./artwork.png"></crt-monitor>

<script type="module" src="https://angelday.github.io/crt-monitor/assets/crt-monitor-1.0.0.js"></script>
```

Or place a copy of `crt-monitor.js` beside your page and serve both over HTTP, as the examples below do:

```html
<crt-monitor src="./artwork.png"></crt-monitor>

<script type="module">
  import "./crt-monitor.js";
</script>
```

Only the source is required. Three attributes decide how a picture looks, each `auto` unless you set it:

| Attribute | Decides | `auto`, the default |
|---|---|---|
| [`renderer`](#rendering) | The CRT effect: `vice` or `crt-geom-deluxe` | VICE for C64 art, CRT-Geom Deluxe otherwise |
| [`input`](#images-and-color-mapping) | What the source is read as: `c64` for C64 art mapped to C64 indices, or `rgb` for its own colors | C64 art when its colors look like the C64's, its own colors otherwise; a laced pair is C64 art |
| [`pixel-aspect`](#aspect-ratio-and-size) | The shape of the picture's pixels | The PAL C64's for C64 art, square otherwise |

```html
<!-- Named as C64 art through VICE -->
<crt-monitor src="./c64.png" renderer="vice" input="c64"></crt-monitor>

<!-- The same C64 colors and proportions through CRT-Geom Deluxe -->
<crt-monitor src="./c64.png" renderer="crt-geom-deluxe" input="c64"></crt-monitor>

<!-- A Neo Geo screenshot in its own colors -->
<crt-monitor src="./neo-geo.png" renderer="crt-geom-deluxe" pixel-aspect="neo-geo"></crt-monitor>

<!-- Four grays, which auto would take for C64 art -->
<crt-monitor src="./game-boy.png" input="rgb"></crt-monitor>
```

Importing the module registers `<crt-monitor>` automatically. With the package installed, the equivalent import is `import "crt-monitor"`. The package is not published to a registry.

Relative image URLs resolve against the page's base URL. Images on another origin must allow access through CORS. The browser needs ES modules, custom elements, and Canvas 2D.

[The example page](https://angelday.github.io/crt-monitor/examples/) shows still, laced, and animated C64 art, reconstructed intent, built-in artwork inspectors, palette comparison, and arcade and console screenshots. Its source and artwork live in `../docs/examples/` and use the website's generated component bundle. To preview, serve the repository root and open `http://127.0.0.1:8765/docs/examples/`:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

## Module Exports

| Export | Description |
|---|---|
| `CRTMonitorElement` | The registered custom element class. It is `null` when imported without a browser DOM, such as during server rendering. |
| `registerCRTMonitor()` | Registers the element and returns its class. Repeated calls reuse a compatible registration. Requires a browser. |

There is no default export. Loading the module, as in the quick start, is sufficient. The engine's rendering, mapping, PNG, GIF, and playback functions are CRTDisplayKit's; this module does not export them.

## Versions And Builds

The element has its own version, and reports it and the version of the CRTDisplayKit engine it was built with as static properties, so a page can read both without importing the module itself:

```js
customElements.get("crt-monitor").version;              // "1.0.0"
customElements.get("crt-monitor").crtDisplayKitVersion; // "0.4.0"
```

Unbundled source, which only the element's own tests load, reports `"source"` as its version.

`vendor/crtdisplaykit.js` is the copy of the CRTDisplayKit engine the element is built with, an ES module that CRTDisplayKit's own build writes and this repository commits, so building the element needs no CRTDisplayKit checkout. Its first line names the engine's version and commit, as in `// CRTDisplayKit 0.4.0 (a1354a0)`. `scripts/engine.sh build` replaces it from the CRTDisplayKit checkout beside this repository, or the one `CRTDISPLAYKIT_DIR` names, and `scripts/engine.sh check` prints a warning for each way the copy differs from that checkout. Change the copy only through the script, never by hand.

`npm run build` writes the ES module to `dist/crt-monitor.js`. `node scripts/build.mjs` takes `--outfile=/absolute/path.js` to write elsewhere and `--format=iife` for a classic script, which registers `<crt-monitor>` when it runs, for contexts that cannot load modules, such as [the browser extension](../Browser/README.md)'s content scripts. `scripts/component.sh` builds such copies and checks their stamps against the checkout. It also builds the website's versioned files, such as `crt-monitor-1.0.0.js`, each of them once; [the website's README](../docs/README.md) describes publishing one. Both formats begin with a banner naming the element's version and the commit they were built from, as in `// <crt-monitor> 1.0.0 (3f6a7f7)`, with `, modified` when built from uncommitted changes, followed by the engine's banner: its version and commit, then the VICE and CRT-Geom Deluxe credits.

## Images And Color Mapping

Use `src` for a PNG or GIF URL, or assign a local `File`, `Blob`, `Uint8Array`, or `ArrayBuffer` containing PNG or GIF bytes to `image`. The element tells them apart by their bytes, not their names or types:

```html
<input id="file" type="file" accept="image/png,image/gif">
<crt-monitor id="picture"></crt-monitor>

<script type="module">
  import "./crt-monitor.js";

  const picture = document.querySelector("#picture");
  document.querySelector("#file").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!file) return;
    picture.image = file;
    try {
      await picture.ready;
    } catch (error) {
      console.error(error.domain, error.code);
    }
  });
</script>
```

You can also assign `{width, height, rgba}`. `rgba` must be a `Uint8Array` or `Uint8ClampedArray` containing tightly packed RGBA bytes, starting at the top-left pixel. The default interpretation is straight alpha and sRGB. Local input is processed in the browser and is not uploaded.

Images retain their original dimensions; no quantization or resizing is performed during import. `input` says what a picture is read as.

`input="auto"`, the default, recognizes a picture by its colors. It is C64 art when it has at most sixteen visible colors, no partially transparent pixel, and C64 colors: canonical colors, a known palette's, or each within a CIEDE2000 distance of 22 of the C64 color it maps to. Every known C64 palette is within that distance; sixteen-color palettes of other machines, such as EGA, PICO-8, and the ZX Spectrum, are not. Any other picture keeps its own colors.

A picture with only a few colors can pass for C64 art without being any: black and white, four grays, and some of CGA's four-color palettes do. Name the input whenever you know what a picture is.

`input="rgb"` keeps a picture's own colors, however many it has. Display mode draws it over black, and Pixels mode keeps its alpha.

`input="c64"` maps the picture to C64 indices, whatever its colors. Exact canonical colors take priority, followed by known palette recognition and then a perceptual match, which the component accepts automatically, so screenshots from different emulators and palettes draw in the same colors. Art that `auto` recognizes is mapped the same way. The picture needs at most sixteen visible colors and no partially transparent pixel; one that doesn't fit fails with `preparation/tooManyColors` or `preparation/partiallyTransparentPixel`, and the last successful image stays. `state.display.hasC64Colors` tells whether the colors would have been recognized.

Changing `input` prepares the current source again, with a new `ready` promise. A fully clear image is rejected either way.

Input and output are limited to 16,384 pixels per side and 16,777,216 pixels in total. Rendering also needs intermediate surfaces within those limits, so a large input may not fit the requested output.

## Rendering

`renderer` chooses the renderer: `auto`, the default, draws C64 art with VICE and other pictures with CRT-Geom Deluxe; `vice` and `crt-geom-deluxe` draw every picture with that renderer, and have no say in how its colors are read. `state.display.activeRenderer` reports the one drawing. Changing the renderer redraws the picture without loading it again. Each renderer keeps its own settings, and both draw at the same window size, so switching renderers does not resize the artwork.

### VICE

VICE shows artwork as VICE 3.10 does: its PAL CRT filter at double size, presented with the bicubic filter of VICE's GTK3 window. Its output equals the native `VICERenderer`'s byte for byte, in every browser. A picture in its own colors goes through the same filter, as the native renderer draws it, with each color's luminance and chroma in place of a C64 color's.

The VICE settings carry a `vice-` prefix. They use the units VICE's settings dialog shows, so values can be copied from VICE, and they default to VICE's own. `chip-revision` selects VICE's 8565 for `vicii-normal` and its 6569R1 for `vicii-first`.

VICE renders its CRT only at double size. `2x`, the default, is VICE's window at double size and `3x` the same frame enlarged with VICE's bicubic filter: for a 320x200 image, 600x400 and 900x600 with aspect correction, or 640x400 and 960x600 without. A 384x272 or 408x293 image is drawn as VICE's normal-border or full-border screen, which decides which rows fall on odd raster lines; any other size starts on the display window's first line.

### CRT-Geom Deluxe

CRT-Geom Deluxe draws MAME 0.289's CRT-Geom Deluxe preset as CRTDisplayKit's native `CRTRenderer.crtGeomDeluxe` does: the picture's colors through MAME's screen brightness and contrast and its HLSL saturation, then the preset's passes, flat or on a curved tube with rounded corners. C64 art draws in the canonical palette. Its settings carry a `crt-geom-deluxe-` prefix, use MAME's units and ranges, and default to the preset with its colors unchanged, except that the tube is flat until `crt-geom-deluxe-curvature` curves it, as everywhere in CRTDisplayKit; see [Rendering Settings](#rendering-settings). The JavaScript renderer is checked against the native CPU renderer's test vectors within the tolerance below, since platforms may round sines, powers, and exponentials differently; in Node on macOS it matches all of them byte for byte.

### WebGL And The CPU

Display mode draws with WebGL 2 where the browser has it, so a slider can change its settings at the display's frame rate, and in JavaScript on the CPU otherwise. The first time each renderer draws, the component draws small test pictures with WebGL and compares them with the CPU's output. VICE must match byte for byte. CRT-Geom Deluxe computes its source-sized passes on the CPU, once per picture and color setting, and draws its final pass on the GPU, which must stay within the tolerance the native Metal renderer meets: every channel within 1 with the preset's nine CRT sliders, curved or flat, with any colors; otherwise at most 0.1% of pixels more than 1 apart in some channel and a mean difference of at most 0.03 per channel. A renderer that fails its check draws on the CPU, as both do when WebGL 2 is missing, its context is lost, or a frame is larger than the GPU's textures. `readback()` always comes from the CPU, which renders it when first requested, so it never depends on a graphics driver. `state.display.accelerated` reports whether the visible frame was drawn with WebGL. One WebGL context serves every `<crt-monitor>` and both renderers in the page, and `canvas` stays a 2D canvas. Pixels mode draws on the CPU. On the CPU, a still image renders once per change, and a laced pair once per phase.

On a high-density display, Display mode draws at the device pixel ratio, rounded to a whole number: VICE filters its frame directly into the display's pixels, so its window on a Retina display is not the standard-density window enlarged, and CRT-Geom Deluxe draws its tube at the display's resolution. The canvas then holds that many pixels per CSS pixel, 1200x800 for a 320x200 image at `2x` on a ratio-2 display, while the element keeps the 600x400 CSS size. The component redraws when the ratio changes, for example when the window moves to another display or the page is zoomed, with a `render` event whose reason is `devicePixelRatio`. Readback keeps one pixel per CSS pixel, so it does not depend on the display. Pixels mode always draws one pixel per CSS pixel. VICE's window can be up to a CSS pixel wider than the image; at `2x` on a high-density display, the canvas's outermost device-pixel columns can fall outside the image, where VICE shows its gray window background, and the component leaves them transparent so `--crt-monitor-background` or the page shows there.

## Laced Artwork And Pixel View

Supply two related phase images instead of `src`:

```html
<crt-monitor
  src-a="./phase-a.png"
  src-b="./phase-b.png">
</crt-monitor>
```

Laced pairs are always C64 art, and `input="rgb"` fails with `component/phasesRequireC64Input`. Both phases must have matching dimensions, valid image data, and at most sixteen distinct visible colors across the pair. The component shares one color mapping between them, detects which phase supplies the even columns, and alternates the images automatically. Inconclusive alignment requires `even-column-phase="phaseA"` or `"phaseB"`.

The default phase duration is 20 ms: a nominal 50 phase slots per second, or 40 ms for a complete A/B cycle. `phase-duration` sets another. Browser scheduling and display refresh determine the visible timing; missed slots are skipped rather than queued.

Set `mode="pixels"` to show sharp pixels with the same scale and aspect correction as Display mode. For a laced pair, this shows the static reconstructed intent. Pixels mode draws C64 art in the drawing renderer's palette: VICE's with the CRT off, adjusted by brightness, contrast, saturation, tint, gamma, and the chip revision, or the canonical palette through CRT-Geom Deluxe's brightness, contrast, and saturation. A picture in its own colors goes through CRT-Geom Deluxe's color settings when it draws, and is unchanged with VICE. Spatial CRT effects apply only to `mode="display"`.

```html
<crt-monitor
  src-a="./phase-a.png"
  src-b="./phase-b.png"
  renderer="vice"
  mode="pixels">
</crt-monitor>
```

`output` selects the scale in both modes and defaults to `2x`. Pixel view uses nearest-neighbor sampling without blending colors. In this example, a 384x272 reconstruction produces a 720x544 canvas at the default `2x` and aspect correction. Set `aspect-correction="false"` for square pixels at 768x544.

## Animated GIFs

A GIF plays as an animation, with `src` or `image` like any picture:

```html
<crt-monitor src="./demo.gif"></crt-monitor>
```

Each frame shows for as long as the GIF says, except that a delay of 10 ms or less shows for 100 ms, as browsers show it. The animation repeats as often as the GIF asks: forever, a number of times, or, without a loop count, once, after which it holds its last frame until `play()` starts it again. Missed frames are skipped rather than queued. `pause()` and `showFrame(index)` step through the frames. A GIF with one frame is a still image.

`input` reads the frames together. With `auto`, the animation is C64 art when the colors of all its frames together are at most sixteen C64 colors, and all of its frames then map to the C64's indices the same way, so a color never changes index, and the renderer and pixel aspect never change mid-animation. `input="c64"` maps the frames that way whatever their colors, and `input="rgb"` keeps every frame's own colors. The animation plays in both modes: Display mode shows each frame through the CRT, and Pixels mode its sharp pixels. `playing="false"` holds the current frame.

The frames decode in the element, the same way in every browser, and their pixels must fit 33,554,432 pixels together, about 320 frames of a 384x272 screen.

## Attributes And Matching Properties

| HTML attribute | JavaScript property | Values | Default |
|---|---|---|---|
| `src` | `src` | PNG or GIF URL | No source |
| `src-a`, `src-b` | `srcA`, `srcB` | Laced phase PNG URLs; both required | No source |
| `even-column-phase` | `evenColumnPhase` | `auto`, `phaseA`, `phaseB` | `auto` |
| `alt` | `alt` | Accessible image label; empty marks it decorative | Canvas label: "C64 artwork", or "Artwork" for a picture in its own colors |
| `renderer` | `renderer` | `auto`, `vice`, `crt-geom-deluxe` | `auto` |
| `input` | `input` | `auto`, `c64` for C64 art, `rgb` for the picture's own colors; see [Images And Color Mapping](#images-and-color-mapping) | `auto` |
| `output` | `output` | `2x`, `3x` | `2x` |
| `mode` | `mode` | `display`, `pixels` | `display` |
| `aspect-correction` | `aspectCorrection` | Boolean | `true` |
| `pixel-aspect` | `pixelAspect` | `auto`, a preset name, or a number from 0.25 through 4; see [Aspect Ratio And Size](#aspect-ratio-and-size) | `auto` |
| `playing` | `playing` | Boolean | `true` |
| `phase-duration` | `phaseDurationMilliseconds` | How long each phase of a laced pair shows, in milliseconds, at least 1 | `20` |

### Rendering Settings

| HTML attribute | JavaScript property | Values | Default |
|---|---|---|---|
| `chip-revision` | `chipRevision` | `vicii-normal` for VICE's 8565, `vicii-first` for its 6569R1 | `vicii-normal` |
| `vice-brightness` | `viceBrightness` | Percent from 0 through 200 | `100` |
| `vice-contrast` | `viceContrast` | Percent from 0 through 200 | `125` |
| `vice-saturation` | `viceSaturation` | Percent from 0 through 200 | `125` |
| `vice-tint` | `viceTint` | Percent from -25 through 25 | `0` |
| `vice-gamma` | `viceGamma` | Number from 0 through 4 | `1` |
| `vice-blur` | `viceBlur` | Percent from 0 through 100 | `50` |
| `vice-scanline-shade` | `viceScanlineShade` | Percent from 0 through 100; the brightness of the lines between scanlines | `75` |
| `vice-odd-line-offset` | `viceOddLineOffset` | Percent from -50 through 50 | `-12.5` |
| `vice-u-only-delay-line` | `viceUOnlyDelayLine` | Boolean; the 1084 monitor's U-only delay line instead of the full PAL delay line | `false` |

VICE's configuration stores these as integers, such as 1250 for 125% contrast and 908 for a tint of -2.3%; a value between two of those steps rounds to the nearer. Brightness, contrast, saturation, tint, and gamma apply in both modes. Blur, scanline shade, the odd-line offset, and the delay line apply only in Display mode. VICE's odd-line phase is left out because it has no effect in VICE's color model.

| HTML attribute | JavaScript property | Values, with MAME's slider name | Default |
|---|---|---|---|
| `crt-geom-deluxe-curvature` | `crtGeomDeluxeCurvature` | Boolean; a curved tube with rounded corners, or flat | `false` |
| `crt-geom-deluxe-brightness` | `crtGeomDeluxeBrightness` | 0.1 through 2; Screen Brightness | `1` |
| `crt-geom-deluxe-contrast` | `crtGeomDeluxeContrast` | 0.1 through 2; Screen Contrast | `1` |
| `crt-geom-deluxe-saturation` | `crtGeomDeluxeSaturation` | 0 through 4; Color Saturation | `1` |
| `crt-geom-deluxe-mask-strength` | `crtGeomDeluxeMaskStrength` | 0 through 1; Shadow Mask Strength | `0.4` |
| `crt-geom-deluxe-mask-bright-boost` | `crtGeomDeluxeMaskBrightBoost` | 0 through 1; Shadow Mask Brightness Boost | `0.4` |
| `crt-geom-deluxe-spot-size` | `crtGeomDeluxeSpotSize` | 0.1 through 0.5; Spot Size Minimum | `0.3` |
| `crt-geom-deluxe-spot-growth` | `crtGeomDeluxeSpotGrowth` | 0 through 0.4; Spot Size Dilation | `0.1` |
| `crt-geom-deluxe-raster-bloom` | `crtGeomDeluxeRasterBloom` | 0 through 0.1; Raster Bloom | `0.01` |
| `crt-geom-deluxe-halation` | `crtGeomDeluxeHalation` | 0 through 0.3; Halation Amplitude | `0.1` |
| `crt-geom-deluxe-blur-width` | `crtGeomDeluxeBlurWidth` | 0.1 through 8; Halation Blur Width | `2` |
| `crt-geom-deluxe-radius` | `crtGeomDeluxeRadius` | 0.5 through 10; Radius of Curvature | `3.5` |
| `crt-geom-deluxe-crt-gamma` | `crtGeomDeluxeCrtGamma` | 0.7 through 4; Simulated CRT Gamma | `2.4` |

Brightness, contrast, and saturation apply in both modes, and the other settings only in Display mode. A value outside its range is rejected.

Boolean attributes accept bare/empty, `"true"`, or `"false"`, ignoring case and surrounding whitespace. For example, use `vice-u-only-delay-line="true"` for the 1084 monitor's delay line. Removing a control attribute restores its default.

JavaScript properties take typed numbers, booleans, or the listed strings. Assigning `null` or `undefined` to a control removes its attribute and restores its default. Invalid control attributes emit `error` and preserve the previous valid settings; invalid control property assignments also throw. Numeric values must be finite and enum strings must match exactly.

### Aspect Ratio And Size

Aspect correction is enabled by default in both modes. For 320x200 C64 art, the component produces 600x400 pixels at `2x` and 900x600 at `3x`, the sizes of VICE's window; see [Rendering](#rendering). Both renderers draw at that size.

`pixel-aspect` gives the shape of a picture's pixels as width over height: a number from 0.25 through 4, or the name of the machine that drew it. `auto`, the default, is `c64` for C64 art and `square` for a picture in its own colors. A value you set applies to either.

| `pixel-aspect` | Machine and mode | Width over height | A typical picture at `2x` |
|---|---|---|---|
| `square` | Square pixels | 1 | 320x200 → 640x400 |
| `c64` | Commodore 64 on PAL | 0.9365 | 320x200 → 600x400 |
| `amiga-pal` | Amiga low resolution on PAL | 1.0396 | 320x256 → 666x512 |
| `amiga-ntsc` | Amiga low resolution on NTSC | 6/7, 0.8571 | 320x200 → 549x400 |
| `snes` | Super NES, and the Mega Drive's 256-pixel mode | 8/7, 1.1429 | 256x224 → 586x448 |
| `mega-drive` | Mega Drive's 320-pixel mode | 32/35, 0.9143 | 320x224 → 586x448 |
| `neo-geo` | Neo Geo | 45/44, 1.0227 | 320x224 → 655x448 |
| `vga` | VGA's 320x200 mode on a 4:3 monitor | 5/6, 0.8333 | 320x200 → 534x400 |

A machine's preset is BT.601's square-pixel rate, 7.375 MHz for PAL and 6 3/22 MHz for NTSC, divided by its pixel clock. For a mode with twice as many pixels per line, such as Amiga high resolution, give half the low-resolution aspect as a number, such as `pixel-aspect="0.5198"`. A square-pixel picture draws as if aspect correction were off.

```html
<crt-monitor src="zelda.png" renderer="crt-geom-deluxe" pixel-aspect="snes"></crt-monitor>
```

Set `aspect-correction="false"` or `picture.aspectCorrection = false` for square-pixel dimensions, whatever the pixel aspect: 640x400 at `2x` or 960x600 at `3x`. This changes geometry in both modes; it does not disable CRT effects in Display mode or change the palette. CSS can resize either view while preserving its intrinsic proportions.

Aspect correction belongs to presentation, independently of how the image is drawn. Keeping the same scale and proportions when switching modes lets you compare laced playback with reconstructed intent without the artwork changing size. Pixels mode still bypasses spatial CRT effects and retains the palette settings.

```js
const picture = document.querySelector("crt-monitor");
picture.mode = "pixels";          // Keep the current scale, proportions, and palette controls.
picture.aspectCorrection = false; // Optionally switch to square pixels in either mode.
```

## JavaScript Properties

The attribute table above also defines settable properties. Additional properties are:

| Property | Description |
|---|---|
| `image` | Local PNG or GIF input or decoded RGBA data. Assigning it clears all source URL attributes; assign `null` to clear the image. |
| `settings` | Frozen rendering settings. Assignment replaces all rendering settings, restoring omitted fields to defaults. |
| `displayPalette` | Read-only snapshot of the 16 sRGB colors the drawing renderer draws C64 indices in for the current settings, in C64 index order: VICE's calibrated colors, or the canonical colors through CRT-Geom Deluxe's color settings. Before an image is drawn, it is the palette of the renderer that would draw C64 art. Each color is a `Uint8ClampedArray` of red, green, and blue. |
| `sourcePalette` | Read-only snapshot of the visible image's own colors in C64 index order: for each of the 16 indices, the source color drawn with it as a `Uint8ClampedArray` of red, green, and blue, or `null` where the image does not use the index. `null` before an image is drawn and for a picture in its own colors. |
| `ready` | Read-only promise resolving to the canvas when the current image has loaded and rendered. |
| `canvas` | Read-only access to the component's current `HTMLCanvasElement`. The component owns its drawing and dimensions; in Display mode on a high-density display, it holds device pixels. |
| `frameSize` | Read-only frozen `{width, height}` of the visible frame in CSS pixels, the size `readback()` reports, or `null` before a frame is drawn. Reading it costs nothing, unlike `readback()`, so it is the way to size a page around the picture after each `render` event. |
| `state` | Read-only frozen snapshot containing `status`, `error`, and `display`. |

Change one property to preserve other settings, or assign `settings` to replace them:

```js
const picture = document.querySelector("crt-monitor");
await picture.ready;
picture.viceSaturation = 100;
picture.viceBrightness = 110;
picture.settings = {}; // Reset every rendering setting to its default.
```

`settings` uses the rendering property names from the tables, such as `viceBlur`, `crtGeomDeluxeHalation`, and `chipRevision`, and holds both renderers' settings. It does not include `renderer`, `input`, `output`, `mode`, `aspectCorrection`, `pixelAspect`, or playback controls. Changing settings reuses the imported image without fetching or decoding it again.

`displayPalette` is available before an image loads. It returns the colors used by Pixels mode for the current settings, including while CRT effects are active. Each read returns independent RGB values.

`sourcePalette` describes the image on screen: the colors in the image and the index each was mapped to, which is the color `displayPalette` draws it with. A palette the import recognizes keeps its indices; other colors are matched to distinct indices by perceptual distance. The two phases of a laced pair and their reconstructed intent share one mapping, so the pair has one source palette, and so do an animated GIF's frames, whose source palette covers every frame. It changes only when another image is drawn, never with the settings, and each read returns independent RGB values.

Setting a nonempty `src` clears the phase URLs. Setting a nonempty phase URL clears `src`. Assigning the same URL attributes again does not reload them. Replacing an image cancels the previous pending load; the last successful image remains visible during loading and after a failed replacement.

Assign a source before awaiting its `ready` promise. Without a source, the initial promise waits. A newer source rejects an unfinished previous attempt with `component/superseded`; removal uses `component/disconnected`, and clearing the source uses `component/noSource`. Control errors are reported separately and do not replace source readiness.

`state.status` is `idle`, `loading`, `ready`, `error`, or `disconnected`. `state.error` holds the latest error or `null`. `state.display` is `null` while disconnected; otherwise it contains `hasImage`, `sourceKind` (`still`, `related`, `animation`, or `null`), `pictureKind` (`c64` for C64 art, `rgb` for a picture in its own colors, or `null`), `hasC64Colors` (whether C64 art's own colors are C64 colors, or `null` for a picture in its own colors), `renderer` (the choice), `activeRenderer` (`vice`, `crt-geom-deluxe`, or `null` without an image), `pixelAspect` (the choice), `activePixelAspect` (the preset or number the picture is drawn at, or `null` without an image), `settings` (equal to the `settings` property), `output`, `mode`, `aspectCorrection`, `playing`, `phase` (`phaseA`, `phaseB`, or `null`), `phaseDurationMilliseconds`, `frameIndex`, `frameCount`, and `ended` (an animated GIF's current frame, its number of frames, and whether it has played as often as it asks, or `null` for any other source), `loading`, `animating`, `accelerated` (whether the visible frame was drawn with WebGL), and `disposed`. Use the top-level `status` for component readiness; `playing` records the preference, while `animating` reports active playback.

The canonical identity palette is frozen to VICE 3.10's CRT-off 8565 colors at its factory color settings. Brightness, contrast, saturation, tint, and gamma are 1000, 1250, 1250, 1000, and 1000 on VICE's resource scales. These correspond to 100%, 125%, 125%, 0%, and 1.00. VICE's settings default to the same factory values. Pepto's former canonical palette remains recognized as `pepto-default` with its original indices.

## Methods

| Method | Result |
|---|---|
| `play()` | Enables laced playback in Display mode and GIF playback in both modes, and starts a GIF that has ended again from its first frame. |
| `pause()` | Pauses on the current phase or frame. |
| `showFrame(index)` | Shows a GIF's frame, from `0` to `state.display.frameCount - 1`. When playing, playback continues from it, so a GIF that has ended plays on to its last frame again; call `pause()` first to step through frames. Throws `controller/noAnimation` without an animated GIF and `controller/invalidFrameIndex` for an index outside it. |
| `readback()` | Returns an owned `{width, height, rgba}` snapshot; `rgba` is a `Uint8ClampedArray`. |

`readback()` requires a connected element with a loaded image. Await `ready` first. For a laced pair in Display mode, it captures the current phase; in Pixels mode, the reconstructed intent. For an animated GIF, it captures the current frame.

Readback includes the selected scale, aspect correction, and palette adjustments in both modes, at one pixel per CSS pixel whatever the display's density. Display mode also includes spatial CRT effects.

Switching to Pixels mode pauses a laced pair while retaining the play preference. Returning to Display resumes if `playing` is true. An animated GIF plays in both modes. Removing the component aborts loading and releases playback resources. Reinsertion retains its parameters and source, reusing prepared data where possible; laced pairs restart at phase A and animated GIFs at their first frame. No manual disposal call is needed.

## Events And Errors

| Event | `event.detail` |
|---|---|
| `loading` | `{status}` when an image load starts. |
| `ready` | `{status, canvas, state}` after the current source renders successfully. |
| `render` | `{status, canvas, state, reason}` after a frame changes; reason is `source`, `settings`, `renderer`, `output`, `mode`, `aspectCorrection`, `pixelAspect`, `phase`, `frame`, or `devicePixelRatio`. |
| `error` | `{status, error}` for loading, control, or playback failures. |

All events bubble across shadow boundaries. The `state` in ready/render events is the display snapshot described above. A `render` event can occur while loading; use `ready` or the `ready` event to detect successful source completion.

```js
const picture = document.querySelector("crt-monitor");
picture.addEventListener("error", event => {
  const {domain, code, details} = event.detail.error;
  console.error(domain, code, details);
});
```

Errors expose `domain`, `code`, and `details`, with an optional `cause`. Check those fields rather than parsing error messages. Examples include `component/httpError` with `details.status`, `component/sourceLoadFailed` for network/CORS failures, `component/incompletePhasePair`, `component/inconclusivePhaseAlignment`, `component/phasesRequireC64Input`, and `component/invalidAttribute` for an attribute value outside its range. Errors from PNG and GIF decoding and import retain their own domains, such as `gifAdapter/invalidGIF` for a file that is not a GIF.

## Styling And Accessibility

The component fits its container and maintains its intrinsic proportions. Set a CSS width to resize it, or style the exposed shadow parts:

```css
crt-monitor {
  width: 720px;
  max-width: 100%;
}
crt-monitor::part(status) {
  color: #666;
}
```

Exposed parts are `canvas` and `status`. CSS variables are `--crt-monitor-background`, `--crt-monitor-status-color`, and `--crt-monitor-image-rendering`. Pixel view defaults to pixelated sampling. A child with `slot="fallback"` replaces the default status content.

The canvas has an image role and uses `alt` as its accessible label. An omitted label defaults to "C64 artwork" for C64 art and "Artwork" for a picture in its own colors; `alt=""` marks it decorative. Loading sets `aria-busy`, and the status region uses polite announcements.

## Artwork Inspector

Add the `inspector` attribute to make the artwork a button once its first source is ready.

```html
<crt-monitor src="artwork.png" renderer="vice" input="c64" alt="C64 artwork" inspector></crt-monitor>
```

The panel starts closed. Click the artwork or activate it with the keyboard to open or close it. Escape and the floating panel's close button also dismiss it. The panel floats beside the artwork at 48rem by 32rem or larger. The floating panel fades out when less than 50% of the artwork is visible and returns once at least 50% is visible. Drag it by its background or use arrow keys on the filename row. Double-click the filename or press Home there to restore its position. In a smaller window it opens below the artwork, after any content supplied with `slot="caption"`. Opening the inspector on another display closes the previous one in that document. Each display retains its own settings.

The inspector shows the filename on one line above the aspect, the source dimensions, rendered dimensions in CSS pixels, and, for C64 art, the drawing renderer's palette, with unused colors crossed out. The aspect is **1:1** for square pixels, or **True** with the pixel aspect ratio, such as **True (0.94)**, and below it the name of a preset's pixels, such as **PAL C64**. For an animated GIF, it plays or pauses the animation, pauses and steps a frame back or forward, wrapping around at either end, and shows the frame number and count. It adjusts the drawing renderer's brightness, contrast, saturation, and CRT mode through the same properties available to scripts, in that renderer's units and ranges. **Reset** restores the drawing renderer's three color values from when the inspector was enabled. For laced artwork with reduced motion requested, the panel disables switching to CRT mode. The `artwork` and `inspector` shadow parts are available for styling.

A page with an Original view can supply an `<img slot="original">` and enable it with the `original-view` attribute. The image takes the place of the CRT canvas inside the same button. The inspector then shows the source palette and image details. The caller supplies and loads the PNG, chooses when to switch views, and controls playback with `pause()` and `play()`.

## License

`<crt-monitor>` is GPL-2.0-or-later, Copyright (C) 2026 Jozsef Schaffer; see [the GPL](../Licenses/GPL-2.0.txt). It carries the CRTDisplayKit engine, which is GPL-2.0-or-later too.

The engine's VICE renderer reproduces the VIC-II PAL CRT emulation of [VICE](https://vice-emu.sourceforge.io/) 3.10, which is GPL-2.0-or-later; VICE's source is the reference for its behavior. Its measured VIC-II colors are data from VICE's color model, credited in [CRTDisplayKit's license notes](https://github.com/angelday/CRTDisplayKit#license). Its CRT-Geom Deluxe renderer adapts the GPL-2.0-or-later shaders by cgwg, Themaister, and DOLLS from MAME 0.289 and reproduces the two-pixel pattern of MAME's CC0 default aperture mask. The bundle's banner credits both.
