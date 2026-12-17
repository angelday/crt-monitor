# CRT Monitor for Aseprite

CRT Monitor shows your pixel art on an emulated CRT while you draw in [Aseprite](https://www.aseprite.org/): VICE 3.10's PAL display for Commodore 64 art, and MAME's CRT-Geom Deluxe for arcade and other pixel art. Both render through [CRTDisplayKit](https://github.com/angelday/CRTDisplayKit).

This repository holds both of its forms:

| | What it is | Where |
|---|---|---|
| **CRT Monitor** | The Aseprite extension, for Aseprite on macOS, Windows, and Linux. | [CRTMonitor/](CRTMonitor/) |
| **CRT Monitor Native** | A build of Aseprite for macOS in which the same extension shows a live CRT view that follows every brush stroke. You build it yourself from Aseprite's source. | [CRTMonitorNative/](CRTMonitorNative/) |

## CRT Monitor

Download the extension from [itch.io](https://angelday.itch.io/commodore-64-crt-monitor) and install it through **Edit → Preferences → Extensions → Add Extension**, then press **Ctrl+Shift+M** with a document open. The [guide](CRTMonitor/README.txt) that comes with it covers setup, every control, and the changelog.

## CRT Monitor Native

Aseprite's license allows building Aseprite for your own use but not sharing the built app, so CRT Monitor Native is a build script rather than a download:

```sh
brew install cmake ninja
git clone https://github.com/angelday/crt-monitor-for-aseprite.git
crt-monitor-for-aseprite/CRTMonitorNative/build.sh
```

[CRTMonitorNative/README.md](CRTMonitorNative/README.md) has the requirements, how to use and update the build, and how it works.

## Versions

CRT Monitor and CRT Monitor Native are released together, under one version number, starting with 2.1. The changelog is in the [guide](CRTMonitor/README.txt).

## Repository

```text
CRTMonitor/
  src/                 the extension; README.md is its developer reference
  Tests/               Lua tests, run with lua from the repository root
  Distribution/samples pictures that come with each release
  README.txt           the guide, with the changelog, that ships with the extension
CRTMonitorNative/
  build.sh             builds Aseprite with CRT Monitor Native
  versions.env         the Aseprite, Skia, and CRTDisplayKit versions it builds from
  Aseprite/            CRT Monitor Native's files and insertions, in Aseprite's tree
  record.sh            takes changes made in work/aseprite into Aseprite/
  Tests/               the headless live-versus-helper comparison
Scripts/
  package-crt-monitor-release.sh  builds the extension's release packages
Licenses/
```

## License

The extension's Lua source is MIT licensed ([Licenses/MIT.txt](Licenses/MIT.txt)), except `c64-bitmap.lua`, a port of GPL code, which is GPL-2.0-or-later. CRTDisplayKit, the `crtdisplaykit` helpers in the extension's releases, and CRT Monitor Native's sources are GPL-2.0-or-later ([Licenses/GPL-2.0.txt](Licenses/GPL-2.0.txt)). Aseprite is not part of this repository; its own license covers the copy you build. The sample pictures belong to their authors, credited in the guide.
