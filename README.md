<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/logos/crt-monitor-logo-vice.png">
    <img src="docs/assets/logos/crt-monitor-logo-vice-light.png" width="630" alt="CRT Monitor">
  </picture>
</h1>

CRT Monitor shows pixel art on an emulated CRT wherever you meet it: while you draw in [Aseprite](https://www.aseprite.org/), on a webpage, and on sites that show C64 art and screenshots. It draws with the PAL CRT emulation of [VICE](https://vice-emu.sourceforge.io/) 3.10, meant for Commodore 64 art, and with the CRT-Geom Deluxe shader of [MAME](https://www.mamedev.org/) 0.289, meant for arcade, console, and other pixel art. Both renderers come from [CRTDisplayKit](https://github.com/angelday/CRTDisplayKit), the engine, which lives in its own repository; this one holds the products built on it.

See it at work on the [website](https://angelday.github.io/crt-monitor/) and its [examples page](https://angelday.github.io/crt-monitor/examples/).

| Product | What it is | Where |
|---|---|---|
| **CRT Monitor for Aseprite** | An extension that shows your artwork on a CRT beside the canvas while you edit, on macOS, Windows, and Linux. | [Aseprite/Extension/](Aseprite/Extension/) |
| **`<crt-monitor>`** | A web component: one self-contained ES module that shows still, interlaced, and animated pixel art on a CRT on any webpage. | [Web/](Web/README.md) |
| **CRT Monitor for Safari** | A Safari extension, in a small Mac app of its own, that shows the C64 art on C64GFX, CSDb, MobyGames, and Lemon64 through `<crt-monitor>`. | [Browser/](Browser/README.md) |

CRT Monitor for Chrome is planned. It will use the same browser extension files, with its own in `Browser/Chrome/`.

## CRT Monitor For Aseprite

Download the extension from [itch.io](https://angelday.itch.io/crt-monitor-for-aseprite) and install it through **Edit → Preferences → Extensions → Add Extension**, then press **Ctrl+Shift+M** with a document open and choose VICE for C64 art or MAME for anything else. It needs macOS 15 or later, Windows x64, or Linux x86-64. The [guide](Aseprite/Extension/README.txt) that comes with it covers setup, every control, the sample pictures, and the changelog; [Aseprite/Extension/src/README.md](Aseprite/Extension/src/README.md) is the developer reference.

### Native Integration

The extension renders after each edit, so a brush stroke appears once it is finished. In an Aseprite with CRTDisplayKit built in, version 2.0.1 and later of the extension follow the stroke while you draw it. Aseprite's license doesn't allow sharing such a build, so [Aseprite/NATIVE-INTEGRATION.md](Aseprite/NATIVE-INTEGRATION.md) guides a coding agent, or a developer, through making one on your own computer. It has been done on macOS; Windows and Linux are untested.

## `<crt-monitor>`

```html
<script type="module" src="https://angelday.github.io/crt-monitor/assets/crt-monitor-1.0.0.js"></script>
<crt-monitor src="artwork.png" inspector></crt-monitor>
```

The element shows PNGs and GIFs. It recognizes C64 art by its colors and draws it with VICE, and draws any other picture in its own colors with CRT-Geom Deluxe. When you know what a picture is, set `renderer`, `input`, and `pixel-aspect` instead. With `inspector`, clicking the picture opens its CRT controls.

The script above is version 1.0.0 and never changes; each new version gets a file of its own, so a page updates when you change the number in its URL. `crt-monitor.js`, without a number, is the website's own copy, which changes as the element does. You can also host a copy yourself. [Web/README.md](Web/README.md) documents the attributes, properties, events, and builds. Building the element needs Node, but no CRTDisplayKit checkout: `Web/vendor/` holds a copy of its JavaScript engine.

## CRT Monitor For Safari

The extension replaces C64 PNGs on the four sites with their VICE rendering and leaves every other picture alone. It needs macOS 15.6 or later and Safari 18 or later. Releases are made as a notarized disk image, but none is published yet; until then, build the **CRT Monitor for Safari** scheme in Xcode, open the app once, and turn the extension on in Safari's settings. [Browser/README.md](Browser/README.md) covers the sites, how it works, and the release.

## Versions

Each product has its own version and release notes:

| Product | Version lives in | Release notes |
|---|---|---|
| CRT Monitor for Aseprite | `Aseprite/Extension/src/package.json` | the Changelog in [Aseprite/Extension/README.txt](Aseprite/Extension/README.txt) |
| `<crt-monitor>` | `Web/package.json` | none yet; 1.0.0 is its first version |
| CRT Monitor for Safari | `MARKETING_VERSION` in the Xcode project | [Browser/CHANGELOG.md](Browser/CHANGELOG.md) |

Every build comes from a known CRTDisplayKit. The Aseprite extension bundles a helper built from a CRTDisplayKit checkout, and each public release carries that source beside it. Each copy of `<crt-monitor>`, the website's and the browser extension's included, names its own commit on its first line and the engine's on its second.

## Repository

```text
AGENTS.md                the working agreement, with the checks to run for each product
Aseprite/
  Extension/             the Aseprite extension
    src/                 the extension; README.md is its developer reference
    Tests/               Lua tests, run with lua from the repository root
    Distribution/        sample pictures that come with each release
    README.txt           the guide, with the changelog, that ships with the extension
    releases.txt         each release's commit and CRTDisplayKit revision, for native builds
  Scripts/
    package-release.sh   builds the extension's release packages
  NATIVE-INTEGRATION.md  the guide to building the monitor's live view into Aseprite
Web/                     <crt-monitor>
  src/                   the element and its inspector
  vendor/                the CRTDisplayKit JavaScript engine it is built with; generated and committed
  scripts/               build.mjs, engine.sh (updates vendor/), component.sh (builds copies for the website and the browser extension)
  test/                  Node tests
  Verification/          browser checks in Chromium and WebKit
Browser/                 the browser extension
  WebExtension/          the files every browser's build shares, with a generated copy of <crt-monitor>
  Safari/                CRT Monitor for Safari: the Xcode project, its app, and its scripts
  Scripts/               vendor-component.sh, which updates the copy of <crt-monitor>
docs/                    the website, published with GitHub Pages; README.md covers it
  assets/                what the homepage and this page show: headings, logos, screenshots, scripts, and copies of <crt-monitor>
  examples/              the examples page and its artwork
  sources/               what the headings, logos, and screenshots are made from, in folders of the same names
Licenses/                the GPL-2.0 and MIT license texts
```

## License

The Aseprite extension's Lua source is MIT licensed ([Licenses/MIT.txt](Licenses/MIT.txt)), except `c64-bitmap.lua`, a port of GPL code, which is GPL-2.0-or-later. Everything else in this repository is GPL-2.0-or-later ([Licenses/GPL-2.0.txt](Licenses/GPL-2.0.txt)): `<crt-monitor>`, the browser extension and its app, the website, and CRTDisplayKit, whose engine and helpers the products carry. VICE and the MAME CRT-Geom Deluxe shaders keep their own notices, which travel with every build. Aseprite is not part of this repository.

The sample pictures and the website's artwork and fonts belong to their authors and owners, credited in the guide and on the website.
