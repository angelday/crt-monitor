# CRT Monitor Native

CRT Monitor Native builds Aseprite for your Mac with a live CRT view inside the [CRT Monitor](../Extension/src/README.md) extension's window. The view follows every brush stroke, before you let go of the mouse, with Aseprite's own brush preview in the picture, and you zoom and pan it like Aseprite's Preview window. The extension, its controls, and its saved settings stay as they are: the same extension shows the live view in this build and works as before in any other Aseprite.

Aseprite's license lets you build Aseprite from its source for your own use, but not give the built app to anyone. So CRT Monitor Native is not a download: `build.sh` fetches Aseprite's source, adds CRT Monitor Native's files, and builds the app on your Mac. macOS only for now.

## Build

You need macOS 14 or later, Xcode or its Command Line Tools (`xcode-select --install`), CMake, Ninja, and about 1 GB of disk space. With [Homebrew](https://brew.sh):

```sh
brew install cmake ninja
git clone https://github.com/angelday/crt-monitor.git
crt-monitor/Aseprite/Native/build.sh
```

The first build downloads Aseprite 1.3.18.7, Aseprite's Skia, and CRTDisplayKit, at the versions `versions.env` pins, into `Aseprite/Native/work/`, and takes a while. The app is `Aseprite/Native/work/build/bin/Aseprite.app`.

## Use

Copy `Aseprite.app` wherever you like, for example to Applications as `Aseprite CRT Monitor Native.app` beside your regular Aseprite, and open it. It shares settings and extensions with your regular Aseprite, so if CRT Monitor 2.1 or later is installed there it is installed here too; otherwise install it through **Edit → Preferences → Extensions → Add Extension**. Open a document and press **Ctrl+Shift+M**: the monitor's title reads **CRT Monitor Native**.

Laced pictures show the extension's regular monitor, rendered by its bundled helper, as in any other Aseprite. **Export → Save as rendered PNG** always uses the helper, so an export is the same file in either Aseprite.

## Update

```sh
git -C crt-monitor pull
crt-monitor/Aseprite/Native/build.sh
```

A rebuild compiles only what changed. Delete `Aseprite/Native/work/` to start from scratch.

## How It Works

`versions.env` pins Aseprite's tag and commit, the Skia release with its SHA-256 for each Mac architecture, and the CRTDisplayKit commit. `Aseprite/` mirrors Aseprite's source tree and holds only CRT Monitor Native's own text:

- New files, such as `src/app/crt/`, as they are.
- For each Aseprite file it adds to, `<file>.insertions`: the SHA-256 of Aseprite's file at the pinned commit, then one `after <line> <count>` header per insertion, followed by the `<count>` lines that go after that line of Aseprite's file.

CRT Monitor Native only adds lines to Aseprite's files; it never changes or removes one. `build.sh` checks every recorded SHA-256 against the pinned Aseprite before it places anything, writes a file only when its content changes, so rebuilds stay incremental, and stops rather than overwrite a file someone edited in `work/aseprite`. Aseprite's CMake gains a `CRTDISPLAYKIT_DIR` option; with it, `crt-preview`, a C++20 library, is the only part that sees CRTDisplayKit's headers, and Aseprite itself stays C++17.

| Part | Files |
|---|---|
| Live view widget: composites the document on every change, renders off the UI thread, zooms and pans like the Preview | `src/app/crt/monitor_view.*` |
| CRTDisplayKit's renders for the view and for the extension, as `crtdisplaykit` makes them | `src/app/crt/monitor_frame.*` |
| Drawing the render into the window on macOS | `src/app/crt/mac_presenter.*`, `mac_drawing.h`, `src/ui/before_display_flip.h`, `src/ui/manager.cpp` |
| What the composite holds: the uncommitted stroke, the brush preview, and reference cels placed as the extension places them, without the layers it leaves out | `src/app/util/expand_cel_canvas.*`, `src/app/ui/editor/editor_render.*`, `src/render/render.*` |
| The Lua API | `src/app/script/dialog_class.cpp` |
| Checks that need no window | `src/app/crt/monitor_probe.cpp` |

## Lua API

The extension uses CRT Monitor Native only when `CRTMonitor.version` is `1`.

| API | What it does |
|---|---|
| `CRTMonitor.render(image, settings [, palette])` | The helper's `--render` of an image, in process. |
| `CRTMonitor.indexed(image [, palette])` | The helper's canonical C64 indices, 16 where transparent. |
| `CRTMonitor.palette(settings)` | The helper's `--palette` for `settings.vice`. |
| `CRTMonitor.source(sprite, frame, settings)` | The picture the live view renders for a frame, with `settings.exclude` layer ids left out and visible reference cels drawn as the extension draws them, and whether it is unprocessed and why. For an unprocessed frame whose visible reference cels hold more pixels than their place on the canvas, a fourth value: what the view shows instead of enlarging the picture, the frame as Aseprite's editor draws it at a zoom that keeps those pixels. |
| `dialog:crtmonitor { id, sprite, frame, width, height, ...settings, exclude, live, refresh, onpaint, center, oncenter }` | The live view. Called again with the same `id`, it reconfigures in place, keeping its zoom and position; `resetZoom = true` returns to the render's size. `center` turns the Preview-style Center on or off, and `oncenter` receives `{ center = false }` when a drag turns it off. `live = false` holds the picture until `refresh = true`. |
| `dialog:column { id, visible }` ... `dialog:endcolumn()` | Widgets stacked in a column beside the previous widget, for the docked CRT options. |

## Develop

`work/aseprite` is an ordinary Aseprite checkout with CRT Monitor Native's files in place. Edit it there, rebuild with `build.sh`, and run `record.sh` to take the changes into `Aseprite/`; `record.sh` refuses changes that alter or remove an Aseprite line, and a file that disappeared from the checkout unless you pass `--remove`. Set `CRTDISPLAYKIT_DIR` to a CRTDisplayKit checkout to build with it instead of the pinned commit, and `CRT_MONITOR_NATIVE_WORK` to use another work folder.

Moving to a new Aseprite release is a port: update `versions.env`, check out the new tag in `work/aseprite`, copy the new files from `Aseprite/`, add the lines each `.insertions` file lists at their new places, build, and run `record.sh`.

## Test

```sh
Aseprite/Native/build.sh --probe
Aseprite/Native/Tests/run-live-parity.sh
```

`--probe` builds and runs `crt-monitor-probe`, which checks renders at the display's backing scale, the render thread, navigation, and the Mac drawing path. `run-live-parity.sh` builds a `crtdisplaykit` helper from the same CRTDisplayKit and runs `Tests/live-parity.lua` in the built Aseprite with `-b`, so no window opens, against this repository's extension, in a temporary Aseprite user folder: it opens the monitor for each kind of document live and through the helper, compares the pictures, clash marks, and controls, and checks Center, the docked CRT options, and the window titles. Whether the view looks and feels right needs a person at the app.
