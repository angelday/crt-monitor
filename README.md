# CRT Monitor

CRT Monitor shows pixel art on an emulated CRT wherever you meet it: while you draw in [Aseprite](https://www.aseprite.org/), on a webpage, and on the C64 art sites you browse. Commodore 64 art goes through VICE 3.10's PAL display, and arcade and other pixel art through MAME's CRT-Geom Deluxe. All of it renders through [CRTDisplayKit](https://github.com/angelday/CRTDisplayKit), the engine, which lives in its own repository; this one holds the products built on it.

| Product | What it is | Where |
|---|---|---|
| **CRT Monitor for Aseprite** | The Aseprite extension, for Aseprite on macOS, Windows, and Linux. | [Aseprite/Extension/](Aseprite/Extension/) |
| **`<crt-monitor>`** | The web component: one self-contained ES module that draws pixel art on a CRT on any webpage. | [Web/](Web/README.md) |
| **CRT Monitor for Safari** | A Safari extension, in a small Mac app of its own, that shows the artwork on C64GFX, CSDb, MobyGames, and Lemon64 through `<crt-monitor>`. | [Browser/](Browser/README.md) |

CRT Monitor for Chrome will come from the same browser extension files, in `Browser/Chrome/`.

[Aseprite/NATIVE-INTEGRATION.md](Aseprite/NATIVE-INTEGRATION.md) is a handover and build specification for building the extension's monitor into Aseprite itself, so that it follows every brush stroke live: what changes for the artist, the Lua API the extension already looks for, how the view works inside Aseprite, laced pictures included, how Aseprite would carry the extension without asking for permissions, and every step and check for building that Aseprite from its source.

The [product website](docs/README.md) is a small static page in `docs/` describing the three tools and CRTDisplayKit.

## CRT Monitor For Aseprite

Download the extension from [itch.io](https://angelday.itch.io/commodore-64-crt-monitor) and install it through **Edit → Preferences → Extensions → Add Extension**, then press **Ctrl+Shift+M** with a document open. The [guide](Aseprite/Extension/README.txt) that comes with it covers setup, every control, and the changelog.

## `<crt-monitor>`

```html
<crt-monitor src="./artwork.png" output="2x"></crt-monitor>
<script type="module" src="./crt-monitor.js"></script>
```

[Web/README.md](Web/README.md) documents the element's attributes, properties, events, and builds. It carries a copy of CRTDisplayKit's JavaScript engine in `Web/vendor/`, so building it needs nothing outside this repository.

## CRT Monitor For Safari

A free direct download, a notarized Mac app that carries the extension. [Browser/README.md](Browser/README.md) covers the sites, the design, and the release.

## Versions

Each product has its own version and release notes:

| Product | Version lives in | Release notes |
|---|---|---|
| CRT Monitor for Aseprite | `Aseprite/Extension/src/package.json` | the Changelog in [Aseprite/Extension/README.txt](Aseprite/Extension/README.txt) |
| `<crt-monitor>` | `Web/package.json` | none yet; 1.0.0 is its first version |
| CRT Monitor for Safari | `MARKETING_VERSION` in the Xcode project | [Browser/CHANGELOG.md](Browser/CHANGELOG.md) |

Every build comes from a known CRTDisplayKit: the Aseprite extension builds its helper from a CRTDisplayKit checkout and ships that source beside each public release, and `<crt-monitor>` carries the engine's banner on its second line.

## Repository

```text
Aseprite/
  Extension/             the Aseprite extension
    src/                 the extension; README.md is its developer reference
    Tests/               Lua tests, run with lua from the repository root
    Distribution/        pictures that come with each release
    README.txt           the guide, with the changelog, that ships with the extension
  Scripts/
    package-release.sh   builds the extension's release packages
  NATIVE-INTEGRATION.md  the handover and build specification for the monitor's live view in Aseprite
Web/                     <crt-monitor>
  src/                   the element and its inspector
  vendor/                the CRTDisplayKit JavaScript engine it is built with; generated and committed
  scripts/               build.mjs, engine.sh (updates vendor/), component.sh (builds copies for other products)
  test/                  Node tests
  Verification/          browser checks in Chromium and WebKit
Browser/                 the browser extension
  WebExtension/          the files every browser's build shares
  Safari/                CRT Monitor for Safari: the Xcode project, its app, and its scripts
Licenses/
docs/                    the static product website
  examples/              the web component examples and their artwork
```

## License

The Aseprite extension's Lua source is MIT licensed ([Licenses/MIT.txt](Licenses/MIT.txt)), except `c64-bitmap.lua`, a port of GPL code, which is GPL-2.0-or-later. Everything else in this repository is GPL-2.0-or-later ([Licenses/GPL-2.0.txt](Licenses/GPL-2.0.txt)): `<crt-monitor>`, the browser extension and its app, and CRTDisplayKit, whose engine and helpers the products carry. VICE and the MAME CRT-Geom Deluxe shaders keep their own notices, which travel with every build. Aseprite is not part of this repository. The sample pictures belong to their authors, credited in the guide.
