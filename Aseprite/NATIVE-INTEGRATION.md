# CRT Monitor for Aseprite: Native Integration

This document describes how CRT Monitor's view is built into Aseprite itself, and specifies that build completely enough for a developer or a coding agent to make it from Aseprite's source, CRTDisplayKit, this repository, and this document alone. The [CRT Monitor for Aseprite](Extension/src/README.md) extension renders through `crtdisplaykit`, the helper program it bundles, which it runs after each edit, so the monitor shows a stroke a moment after it is placed. Built into Aseprite, the same rendering runs in process, and the monitor follows every stroke while it is being drawn.

The plugin stays as it is, and the integrated Aseprite carries it inside the app. It looks for the `CRTMonitor` Lua API described below: in an Aseprite that provides it, the monitor shows the native live view in place of the helper's picture, and in any other Aseprite it works as it always has. Everything the integration needs on the plugin's side is in the extension in this repository.

The integrated Aseprite is called Aseprite CRT here: Aseprite with the live view, a name, icon, and bundle identifier of its own, and the extension inside it. An implementation exists for Aseprite 1.3.18.7 on macOS, kept privately for the author's own use, since Aseprite's license allows building and modifying Aseprite only for personal use. This document holds none of Aseprite's code: it names the Aseprite files, functions, and members each change touches at the pinned release, and gives the integration's own code where its exact form matters, such as declarations, build settings, and the arithmetic that has to match the helper.

## Using This Document

1. Read [What Changes for the Artist](#what-changes-for-the-artist), [The Contract](#the-contract-crtmonitor-version-1), and [How It Works](#how-it-works) for the design.
2. Follow [Building Aseprite CRT](#building-aseprite-crt) in order: the sources, the changes to Aseprite's files, the new files, the build, the extension, the app, and the install.
3. The build is done when every check in [Checking It](#checking-it) passes. A person at the app then checks what needs a window.

Everything is pinned: Aseprite's commit, its prebuilt Skia, CRTDisplayKit, CMake, and Ninja. Line numbers and SHA-256s refer to those pins. Another Aseprite release is a port, described in [Porting to Another Aseprite Release](#porting-to-another-aseprite-release).

## What Changes for the Artist

CRT Monitor comes with Aseprite: there is nothing to install, and Aseprite never asks whether its scripts may run a program or read and write files. The monitor window, its controls, and the settings each document saves are the extension's, as in any Aseprite. Its picture is a live view:

- It follows every change to the document, including the stroke being drawn before the mouse button is released, Aseprite's brush preview, pixels being moved, and text being typed.
- Laced pictures are live too: both phases follow the stroke, alternating every PAL frame with **Flicker** on, or blended with it off.
- Pinch and wheel zoom step through 100% → 125% → 150% → 175% → 200%. The percentage beside **Default zoom** shows the current zoom, and pressing the button returns it to 100%, the whole 2x render. The wheel follows Aseprite's preferences, any mouse button drags the view, and **Center** follows the editor's visible area until a drag turns it off.
- Zooming replaces **2x**, **3x**, and **2x detail**, and **CRT options** dock beside the view instead of opening a window.
- The monitor's title reads **CRT Monitor Native**.

**Export → Save as rendered PNG** still goes through the helper, so an export is the same file in any Aseprite; a laced picture exports the blend of the helper's renders of its two phases.

## The Contract: `CRTMonitor` Version 1

An Aseprite with the integration defines a global `CRTMonitor` table with `version = 1`, and its `Dialog` gains three methods. The extension uses the live view only when `CRTMonitor.version` is `1`. An Aseprite whose view also plays laced pictures sets `CRTMonitor.laced = true`; without it, the extension renders laced pictures through the helper, as in stock Aseprite. A capability the extension can do without is a field like `laced`; a change the extension can't use as it is takes a new version, together with an extension that knows it.

| API | What it does |
|---|---|
| `CRTMonitor.laced` | `true` when `dialog:crtmonitor` plays laced pictures. |
| `CRTMonitor.zoomLabel` | `true` when `dialog:crtmonitor` can update a zoom readout. |
| `CRTMonitor.render(image, settings [, palette])` | The helper's `--render` of an image, in process. It renders the one picture it is given and ignores `laced`. |
| `CRTMonitor.indexed(image [, palette])` | The helper's canonical C64 indices, 16 where transparent, for the extension's clash checks. |
| `CRTMonitor.palette(settings)` | The helper's `--palette` for `settings.vice`: the 16 display colors as swatches. |
| `CRTMonitor.source(sprite, frame, settings)` | The picture the live view renders for a frame, with the `settings.exclude` layers left out and visible reference cels drawn as the extension draws them, and whether it is shown without CRT processing and why. For such a frame whose visible reference cels hold more pixels than their place on the canvas, a fourth value: the frame as Aseprite's editor draws it, at a zoom that keeps those pixels, which the view shows instead of an enlarged picture. |
| `dialog:crtmonitor { id, sprite, frame, width, height, ...settings, exclude, live, refresh, onpaint, center, oncenter, zoomLabel }` | The live view. Called again with the same `id`, it reconfigures in place and keeps its zoom and position. `resetZoom = true` returns to the render's size. `zoomLabel` names a dialog label that shows the zoom percentage. `live = false` holds the picture until `refresh = true`. `center` turns Center on or off, and `oncenter` receives `{ center = false }` when a drag turns it off. `onpaint` draws the extension's marks over the picture. With `laced`, it splits the picture into its two phases and plays them. |
| `dialog:column { id, visible }` ... `dialog:endcolumn()` | Widgets stacked in a column beside the previous widget, for the docked CRT options. |

`settings` is what the extension would hand the helper: `emulation` (`"VICE"` or `"MAME"`), `scale`, `trueAspect`, `doubleWidth` for 2:1 pixels, `managedPalette` for a document on the extension's C64 palette, `exclude`, the ids of the layers to leave out (the extension's own annotation layers, such as its clash marks), and either `vice = { model, brightness, contrast, saturation }`, on VICE's resource scales, or `mame = { pixelAspect, curvature, brightness, contrast, saturation }`, rounded to two decimals. A laced VICE picture adds `laced = true` and `lacedFlicker`, the **Flicker** switch: alternate the phases, or show their blend. [The Lua API in Detail](#the-lua-api-in-detail) gives every field's type, default, and error.

Every picture must match the helper's for the same input. The source the view renders equals the helper's input exactly, and so do the indices, the display palette, an unprocessed preview, and its reference detail. A render matches the helper's within one level per channel: the helper is built with SwiftPM and Aseprite with CMake, and their compilers may round the same floating-point arithmetic differently, so a render passes when no channel differs by more than 1, or when at most 0.1% of channels differ by more than 1 and the mean difference is at most 0.03. For a laced picture, each phase matches the helper's render of that phase, and the blend is the extension's blend of those renders. That is what lets the extension export through the helper and show everything else live without a visible seam.

## How It Works

### CRTDisplayKit Inside Aseprite

Aseprite's CMake gains an option naming the `Cpp/` directory of a [CRTDisplayKit](https://github.com/angelday/CRTDisplayKit) checkout. With it, CRTDisplayKit's C++ core builds as part of Aseprite, wrapped by one small static library, the only code that includes CRTDisplayKit's headers: CRTDisplayKit needs C++20, and Aseprite builds as C++17. Everything else the integration adds compiles only with that option, behind one compile definition; without it, Aseprite builds as before.

The wrapper's functions do what the helper's commands do when the extension runs them, as CRTDisplayKit's own CLI calls the core: a render of the pixels the extension would save as the helper's input, drawn at a given backing scale; the canonical C64 indices; and VICE's display palette.

### The Composite

The view composites the frame as the extension prepares it for the helper, without the temporary document copy the extension makes:

- Aseprite's document renderer gains two optional hooks: a layer filter, which leaves out the `exclude` layers as if they were hidden, and a cel source, which lets the caller draw a cel from another image at other bounds. The view uses the second to draw each visible reference cel as an ordinary cel at its whole-pixel place on the canvas, from its own pixels resized there nearest-neighbor, as the extension does; Aseprite's own reference drawing samples a fractional placement differently.
- For the stroke in progress, the editor's renderer remembers the tool loop's image it last received for preview, and Aseprite's cel canvas expansion gains a way to copy the whole destination canvas, with the cel's own pixels wherever the tool loop hasn't drawn yet, since the editor repaints only the areas a stroke touches. The view composites that image in place of the layer being drawn on, and the editor's extra cel, the brush preview, pixels being moved, or text being typed, over it.
- For a document on the managed C64 palette, the view also composites the frame's palette indices, the path that maps colors exactly, as long as no reference cel changes the picture.
- A frame the extension shows without CRT processing follows the extension's rules for it, including the reference detail above, up to 4 megapixels.

### The View

A new UI widget watches the document, its pixels, layers, cels, palette, size, and color mode, and the editor that opened the monitor, for its frame, layer, and scrolling. A change marks the view dirty; it composites on the UI thread, never waiting for a document that a filter or script holds, and hands the picture to a render thread of its own, where the newest picture replaces any older one still waiting. A renderer too slow to follow a stroke at full resolution, MAME's at a backing scale above 1, draws a 1x draft first and the full frame once the edits pause for 150 ms.

The view renders at the display's backing scale, device pixels per point, so on a Retina display the CRT's scanlines and mask are drawn at the screen's resolution rather than at Aseprite's UI scale. On macOS a native view over Aseprite's window shows that picture, clipped to the widget's visible rectangles. Aseprite's UI manager gains a signal it sends after the widgets have painted and before the display flips, where the native view catches up, so it moves with the dialog and stays behind the windows over it. Without the native view, the widget draws the picture into Aseprite's own pixels; the implementation has been built and used only on macOS.

The extension's marks, the clash tints and the cell outline, come from the dialog's `onpaint` and are drawn over the visible part of the picture.

The monitor adds quarter steps between 1× and 2× to Aseprite's editor zoom levels. A pinch builds up to the next step. The scroll limits follow the editor, Center follows the Preview window, and the wheel uses the zoom and scroll actions from Aseprite's wheel preferences.

### Laced Pictures

A laced multicolor picture is two bitmaps the VIC-II alternates every frame, the second shifted one hires pixel right. The document holds the intent, the hires picture the two add up to, and with `laced` the view splits each composite into its phases exactly as the extension's `laced.split` does: the even phase shows each even column across it and the next column on the normal grid, the odd phase does the same for odd columns one pixel to the right, and its column 0 repeats the intent's pixel. The render thread renders both phases of the same composite as one job, so the two never come from different moments of a stroke. Laced pictures are VICE's, so there is no draft.

With `lacedFlicker`, the view alternates the two renders every 20 ms, a PAL frame, timed by the display's refresh. The extension's own flicker comes from a Lua `Timer`, which follows Aseprite's UI loop and stops while the helper runs. Without `lacedFlicker`, the view shows the phases averaged in linear light, rounded as the extension's 256 x 256 lookup table rounds them, so the blend equals the one the extension exports. Changing `lacedFlicker` switches what the view shows without rendering again. A laced picture has no clash checks, so no marks are drawn over it.

### The Bundled Extension

Aseprite already ships its palettes, dithering matrices, and default theme as built-in extensions in its `data/extensions/` folder, and loads extensions with scripts from there as it does from the user folder. Aseprite CRT carries the extension there as `data/extensions/crt-monitor/`, laid out as its release package, helper included, signed with the app on macOS. Like any built-in extension, it is on by default, can be turned off in **Edit → Preferences → Extensions**, and can't be uninstalled. Four additions make it work as an installed copy does, without a prompt:

- **Script access.** Aseprite asks before a script runs a program or opens a file, and remembers the answer for each script path in `aseprite.ini`. The integration gives scripts in the bundled extension's folder full access without asking: the folder is inside the app, so nothing else can put a script there. Being built-in isn't enough: on macOS, Aseprite also counts the `data/extensions/` folder inside the user folder as its own, so the integration finds the app's folder from the path of Aseprite's executable and trusts only scripts inside it.
- **Preferences.** Aseprite saves an extension's `plugin.preferences` as `__pref.lua` in the extension's own folder. For a built-in extension that folder is inside the app, which the artist's account may not be allowed to change and a signed macOS app must not change. The bundled extension's preferences go to `extensions/crt-monitor/__pref.lua` in the user folder instead, where an installed copy keeps them, so they carry over between the two.
- **One copy.** Aseprite loads every extension folder it finds without comparing names, so a copy the artist installed from a release would load beside the bundled one, with every command and key twice. While the bundled extension is present, the integration skips any other extension folder named `crt-monitor`: the bundled copy is the one built and checked with the app's `CRTMonitor`. A copy installed for a regular Aseprite that shares the user folder stays there, and that Aseprite keeps using it.
- **Installing.** **Edit → Preferences → Extensions → Add Extension** offers to update an extension with the same name by uninstalling it first, which a built-in extension refuses. Given a `crt-monitor` package, the integration instead says that the app comes with CRT Monitor and installs nothing.

### The Extension's Side

`live.eligible` in `crt-monitor.lua` makes an active-frame render live when `CRTMonitor.version` is `1`, and a laced VICE picture's only when `CRTMonitor.laced` is also true. `live.render` then takes the composite from `CRTMonitor.source`, shows an unprocessed frame with the same reasons as the helper's path, renders the rest with `CRTMonitor.render` at 2x with the settings the helper would get, the first phase for a laced picture, checks clashes on `CRTMonitor.indexed` with `c64-bitmap.lua` except in a laced picture, and puts a `dialog:crtmonitor` view in the monitor. CRT options and **Flicker** reach the view at its frame rate, and the saved profile, the managed palette, and the clash checks follow after a pause. Export renders the same source through the helper: a laced picture's two phases in one helper call, then their blend. [Aseprite/Extension/src/README.md](Extension/src/README.md) describes the extension's side in full.

## Building Aseprite CRT

### What You Need

- A Mac with macOS 15 or later, Apple silicon or Intel.
- Xcode's Command Line Tools with Swift 6 or later, for `git`, `clang`, and `swift`. Xcode itself isn't needed.
- About 2 GB of disk space.
- A checkout of this repository, for the extension, and network access to GitHub.

### The Sources

| What | Version | From | SHA-256 |
|---|---|---|---|
| Aseprite | tag `v1.3.18.7`, commit `a6667e23bf1e962cc6125d2d480bc2dc37fde519` | `https://github.com/aseprite/aseprite.git`, with its submodules | |
| Aseprite's prebuilt Skia | `m124-08a5439a6b` | `https://github.com/aseprite/skia/releases/download/m124-08a5439a6b/Skia-macOS-Release-arm64.zip`, or `-x64.zip` on Intel | arm64 `22663000967fc2c3f1a78190082228474955de02ffd13a352b39a48b204dac9a`, x64 `c11c5fbfa3f8cdefa2255d37cdd1eca823d195ff61929f457a4714f1b6db500a` |
| CRTDisplayKit | commit `211ae048c196d92bfb46a915b881fb2e3946759d` | `https://github.com/angelday/CRTDisplayKit.git` | |
| CMake | 4.5.1 | `https://github.com/Kitware/CMake/releases/download/v4.5.1/cmake-4.5.1-macos-universal.tar.gz`; only `CMake.app/Contents/bin/cmake` and `share/cmake-4.5` are needed | `e1fb288543e4eb2a410e385ecebc64323bda51f0205782f2b094ccd5d572ca2d` |
| Ninja | 1.13.2 | `https://github.com/ninja-build/ninja/releases/download/v1.13.2/ninja-mac.zip` | `c99048673aa765960a99cf10c6ddb9f1fad506099ff0a0e137ad8960a88f321b` |

```sh
git clone --recursive --depth 1 --shallow-submodules --branch v1.3.18.7 https://github.com/aseprite/aseprite.git aseprite
git -C aseprite rev-parse HEAD   # must print a6667e23bf1e962cc6125d2d480bc2dc37fde519
git init CRTDisplayKit
git -C CRTDisplayKit remote add origin https://github.com/angelday/CRTDisplayKit.git
git -C CRTDisplayKit fetch --depth 1 origin 211ae048c196d92bfb46a915b881fb2e3946759d
git -C CRTDisplayKit checkout --detach 211ae048c196d92bfb46a915b881fb2e3946759d
```

Unzip Skia into a folder of its own; it holds `out/Release-arm64/libskia.a` or `out/Release-x64/libskia.a`. A newer CRTDisplayKit works as long as [Checking It](#checking-it) passes, but the helper inside the app must come from the same CRTDisplayKit as the core compiled into Aseprite.

### Changes to Aseprite's Files

Two rules hold throughout:

- Only add lines. No line of Aseprite's is changed or removed, so a port means placing the additions again. Each anchor below names the function and the line at the pinned commit after which the addition goes.
- Additions in `src/app/` that use the integration go inside `#ifdef WITH_CRT_PREVIEW`, which the CMake block below defines for `app-lib` only when `CRTDISPLAYKIT_DIR` is set. The hooks in `src/render/`, the editor's renderer, the cel canvas, and `src/ui/` are generic and inert until something calls them, so they compile unguarded.

Before adding anything, check that the files are the pinned ones by running `shasum -a 256 -c` in the Aseprite checkout on this list:

```text
8e50b336157fd0e3df351015760b52efa38730602701f639338e52be2c7ba20b  data/widgets/about.xml
992e038d7775215b331c2a7c9b96077cee16ec59c5160ea87fac69a89f812c6f  src/app/CMakeLists.txt
740fdc018f1a776115380bd18dd968f39ca52c84fe5a4aa316d448440baafe01  src/app/app.cpp
e73d7f1efc260b074641cf763b6c30e6519071e495d2bc6860e5658e179a767c  src/app/app_menus.cpp
5b3a33068bc5ed42425168264573d26df352455ccde2895696970f3ba4d3f121  src/app/commands/cmd_about.cpp
7325d62b4e7c2deb8574d01821d8418d0a2a8e00e63d67686168f38cdfbd4070  src/app/commands/cmd_options.cpp
45d091bc6ea2b843119927c34ec231a54e884e4271b2f9e8592aee266fcadc91  src/app/extensions.cpp
1c7330f2c4d1a007ced4f8f909f639f886c224bb088f172ec4f28fcd1f9f378d  src/app/script/dialog_class.cpp
f5881b172e00d076343b51519baa8fa5a0ec112a22dcd92a0bb9a05814d51d0c  src/app/script/security.cpp
a48ddeda387da263fca7463e14a6685530022159ea54597968ca593e80ff5b06  src/app/ui/editor/editor_render.cpp
7213b309ed57d5036cd5bfbb6e3e120f8f59988e8e1ddfa8ee98a629c12c7ce6  src/app/ui/editor/editor_render.h
7226dd4413491303e66f95ba7992da4f44be070fcca01e35d664f4dc82ad9434  src/app/ui/status_bar.cpp
d51db848475568efc672a77e2e8acd8a5cbb8f5678c92e059403dbb54fb1c4e3  src/app/util/expand_cel_canvas.cpp
d5a4b33a3d347874b82140a8a88830b776c661f55c92209b041bb0363ac4cd76  src/app/util/expand_cel_canvas.h
e0efb185e3d23a1b07a0f15126e87aa47d93aeb6b417ea8dec79a66d57bfe8c8  src/render/render.cpp
85c3d4b19fe736687f18bb26a8a2d130788a904c7c16b6219006d70a32d96277  src/render/render.h
d3257da9b3f14e06e2d9c2564dbc0f8f68eca1cb7b3cf6e8fabc8aa0440bf7e7  src/ui/manager.cpp
```

| Area | Files | What they gain |
|---|---|---|
| Build | `src/app/CMakeLists.txt` | The CRTDisplayKit option, the wrapper library, the new sources, and the probe |
| Composite | `src/render/render.*`, `src/app/ui/editor/editor_render.*`, `src/app/util/expand_cel_canvas.*` | The layer filter and cel source hooks, the tool loop's preview image, and the whole destination canvas while a stroke is drawn |
| Native view | `src/ui/manager.cpp`, new `src/ui/before_display_flip.h` | The signal before the display flips |
| Lua API | `src/app/script/dialog_class.cpp` | `CRTMonitor`, `Dialog:crtmonitor`, `Dialog:column`, and `Dialog:endcolumn` |
| Bundled extension | `src/app/extensions.cpp`, `src/app/script/security.cpp`, `src/app/commands/cmd_options.cpp` | Preferences in the user folder, skipping any other copy, full script access, and Add Extension's answer to a second copy |
| Identity | `src/app/app.cpp`, `src/app/app_menus.cpp`, `src/app/commands/cmd_about.cpp`, `data/widgets/about.xml`, `src/app/ui/status_bar.cpp` | The app's name and version in the window title, the macOS app menu, and the About box, with a note on what the build is |
| New | `src/app/crt/` | The view widget, the CRTDisplayKit wrapper, the macOS native view, the bundled extension's paths, the app's name, and the probe |

#### Build: `src/app/CMakeLists.txt`

After its last line, the `endif()` at line 853:

```cmake
set(CRTDISPLAYKIT_DIR "" CACHE PATH "Path to CRTDisplayKit's Cpp directory, for Aseprite CRT")
set(ASEPRITE_CRT_NAME "Aseprite CRT" CACHE STRING "Aseprite CRT's name, for the About box, the window title, and the app menu")
set(ASEPRITE_CRT_VERSION "" CACHE STRING "Aseprite CRT's version, for the About box and the window title")
if(CRTDISPLAYKIT_DIR)
  set(CRTDISPLAYKIT_VIEWER OFF)
  add_subdirectory("${CRTDISPLAYKIT_DIR}" crt-core EXCLUDE_FROM_ALL)
  # CRTDisplayKit needs C++20; Aseprite builds as C++17, so only this library sees its headers.
  add_library(crt-preview STATIC crt/monitor_frame.cpp)
  if(APPLE)
    target_sources(crt-preview PRIVATE crt/mac_presenter.mm)
    set_source_files_properties(crt/mac_presenter.mm PROPERTIES COMPILE_OPTIONS "-fobjc-arc")
  endif()
  target_compile_features(crt-preview PRIVATE cxx_std_20)
  target_link_libraries(crt-preview PRIVATE crtdisplaykit laf-os)
  target_sources(app-lib PRIVATE crt/monitor_view.cpp crt/bundled_extension.cpp)
  target_link_libraries(app-lib crt-preview)
  target_compile_definitions(app-lib PRIVATE WITH_CRT_PREVIEW)
  # Only app_name.cpp sees the name and version, so only it compiles again when they change.
  target_sources(app-lib PRIVATE crt/app_name.cpp)
  set_property(SOURCE crt/app_name.cpp APPEND PROPERTY COMPILE_DEFINITIONS
    "ASEPRITE_CRT_NAME=\"${ASEPRITE_CRT_NAME}\"" "ASEPRITE_CRT_VERSION=\"${ASEPRITE_CRT_VERSION}\"")
  add_executable(crt-monitor-probe EXCLUDE_FROM_ALL crt/monitor_probe.cpp)
  target_link_libraries(crt-monitor-probe PRIVATE app-lib crt-preview)
endif()
```

`crtdisplaykit` is the core library target CRTDisplayKit's `Cpp/CMakeLists.txt` defines; `CRTDISPLAYKIT_VIEWER OFF` leaves its viewer out.

#### Composite: `src/render/render.h` and `render.cpp`

In `render.h`, `#include <functional>` after line 26; in `class Render`'s public part, after line 65 (the `setSelectedLayer` declaration):

```cpp
// Leaves out every layer the filter rejects, as if it were hidden.
void setLayerFilter(std::function<bool(const Layer*)> filter) { m_layerFilter = std::move(filter); }
// Lets the caller draw a cel from another image, at other bounds, in place of the one the render chose.
void setCelSource(std::function<void(const Layer*, const Cel*, const Image*&, gfx::RectF&)> source)
{
  m_celSource = std::move(source);
}
```

and after line 204 (the `m_composeGroups` member) the members `std::function<bool(const Layer*)> m_layerFilter;` and `std::function<void(const Layer*, const Cel*, const Image*&, gfx::RectF&)> m_celSource;`.

In `render.cpp`, in `Render::renderPlan`:

- After line 979, the assertion that a planned layer is visible: `if (m_layerFilter && !m_layerFilter(layer)) continue;`
- After line 1057, where the plan has chosen the cel's image and bounds (the preview image, or the cel's own image with `boundsF()` for a reference layer and `bounds()` otherwise) and before it draws them: `if (m_celSource) m_celSource(layer, cel, celImage, celBounds);`

#### Composite: `src/app/ui/editor/editor_render.h` and `editor_render.cpp`

In `editor_render.h`, `#include <optional>` after line 23; in `class EditorRender`'s public part, after line 74:

```cpp
// The tool loop's image while the user draws, as setPreviewImage() last gave it, for other views of the
// document that composite the stroke too.
struct PreviewImage {
  const doc::Layer* layer = nullptr;
  doc::frame_t frame = 0;
  const doc::Image* image = nullptr;
  const doc::Tileset* tileset = nullptr;
  gfx::Point pos;
  doc::BlendMode blendMode = doc::BlendMode::NORMAL;
};
const std::optional<PreviewImage>& previewImage() const { return m_previewImage; }
```

and after line 104 (the `m_renderer` member) `std::optional<PreviewImage> m_previewImage;`. In `editor_render.cpp`, `EditorRender::setPreviewImage` stores its arguments after it hands them to the renderer (after line 145): `m_previewImage = PreviewImage{ layer, frame, image, tileset, pos, blendMode };`. `EditorRender::removePreviewImage` clears it after line 150: `m_previewImage.reset();`.

#### Composite: `src/app/util/expand_cel_canvas.h` and `expand_cel_canvas.cpp`

In `class ExpandCelCanvas`'s public part, after line 101:

```cpp
// For a view that renders a whole layer while the tool loop draws into it (the editor repaints only the
// areas the tool loop touches): a copy of the active destination canvas with the cel's own pixels where the
// tool loop has not validated it yet. nullptr when image is not the active destination canvas, or for
// tilemap layers.
static ImageRef wholeDestCanvas(const Image* image);
// wholeDestCanvas() for given images: dst placed at dstOrigin and holding pixels in validDst (its own
// coordinates), and the cel's image src placed at srcOrigin, or nullptr for no cel.
static ImageRef wholeCanvas(const Image* dst,
                            const gfx::Region& validDst,
                            const gfx::Point& dstOrigin,
                            const Image* src,
                            const gfx::Point& srcOrigin);
```

In `expand_cel_canvas.cpp`, define both after line 587, before `ExpandCelCanvas::validateDestCanvas`. They use the file's `singleton`, the `ExpandCelCanvas` the tool loop is drawing with, and its members `m_dstImage`, `m_validDstRegion`, `m_bounds`, `m_layer`, `m_celCreated`, `m_celImage`, and `m_origCelPos`:

- `wholeDestCanvas(image)` returns `nullptr` unless there is a `singleton`, `image` is its `m_dstImage`, and it has an `m_layer` that isn't a tilemap. Otherwise it returns `wholeCanvas(image, m_validDstRegion, m_bounds.origin(), m_celCreated ? nullptr : m_celImage.get(), m_origCelPos)`: a new cel has no pixels of its own, so its canvas starts transparent.
- `wholeCanvas` copies `dst` (`Image::createCopy`). When `src` is given and has `dst`'s pixel format, it fills each rectangle `rc` of `dst`'s bounds outside `validDst` from `src` with `whole->copy(src, gfx::Clip(rc.x, rc.y, rc.x + dstOrigin.x - srcOrigin.x, rc.y + dstOrigin.y - srcOrigin.y, rc.w, rc.h))`.

#### Native view: `src/ui/before_display_flip.h` and `src/ui/manager.cpp`

A new header:

```cpp
#pragma once
#include "obs/signal.h"

namespace ui {
// Native child views synchronize visibility after widget painting and before display.
inline obs::signal<void()>& beforeDisplayFlip()
{
  static obs::signal<void()> signal;
  return signal;
}
}
```

`manager.cpp` includes it after line 21 and sends the signal first thing in `Manager::flipAllDisplays`, after its opening brace at line 308: `beforeDisplayFlip()();`.

#### Lua API: `src/app/script/dialog_class.cpp`

- After line 17, guarded: `app/crt/monitor_view.h`, `app/script/docobj.h`, `doc/image.h`, `doc/palette.h`, and `doc/sprite.h`.
- `struct Dialog` gains three members after line 143, all `nullptr` to start, for `Dialog:column`: `ui::Grid* wipColumn` (the column being filled), `ui::HBox* columnRow` (the row it joins), and `ui::Grid* columnParentGrid` (the grid it interrupts).
- After line 1308, the end of the canvas message helper and before `Dialog_canvas`: the settings reader, the image conversions, `CRTMonitor_render`, `CRTMonitor_indexed`, `CRTMonitor_palette`, `CRTMonitor_source`, `Dialog_crtmonitor`, `Dialog_column`, and `Dialog_endcolumn`, as [The Lua API in Detail](#the-lua-api-in-detail) specifies.
- In `Dialog_repaint`'s loop over the dialog's widgets, after line 1817: a child whose type is `crt::MonitorView::Type()` calls `repaintOverlay()`, so `Dialog:repaint()` repaints the extension's marks.
- In the `Dialog` methods table, after line 2077 (the `file` entry): `{ "crtmonitor", Dialog_crtmonitor }`, `{ "column", Dialog_column }`, and `{ "endcolumn", Dialog_endcolumn }`.
- In `register_dialog_class`, after line 2102 (`REG_CLASS_PROPERTIES(L, Dialog);`): a new table with `version = 1`, `laced = true`, and the functions `render`, `indexed`, `source`, and `palette`, set as the global `CRTMonitor`.

#### Bundled extension: `src/app/extensions.cpp`, `src/app/script/security.cpp`, and `src/app/commands/cmd_options.cpp`

`extensions.cpp` includes `app/crt/bundled_extension.h` after line 63, then:

- In `Extension::initScripts`, after line 922, where it has loaded `__pref.lua` from the extension's folder into `plugin.preferences`: when `crt::is_bundled_extension(m_path)` and `crt::bundled_extension_preferences()` is a file, push the plugin object (`m_plugin.pluginRef`), run the file with `luaL_loadfile` and `lua_pcall(L, 0, 1, 0)`, and set the result as its `preferences`; on an error print the message to Aseprite's `Console`.
- In `Extension::exitScripts`, after line 976, after the scripts' `exit()` calls and before Aseprite saves `plugin.preferences`: for the bundled extension, when `preferences` is a non-empty table, serialize it with the file's `serialize_table` into `return ...`, create the file's folder, and write it to `crt::bundled_extension_preferences()`, logging any failure. Then replace `preferences` with an empty table, so Aseprite's own save, which follows, writes nothing into the app.
- In `Extensions::Extensions()`, after line 1079, where each folder's `isBuiltinExtension` is computed: skip the folder, with a log line, when its name is `crt::kBundledExtensionName`, `crt::bundled_extension_path()` isn't empty, and `crt::is_bundled_extension(dir)` is false.

`security.cpp` includes the same header after line 28. In `ask_access`, after line 319, the check that refuses a script without a filename: `if (crt::is_bundled_extension_script(script)) return true;`.

`cmd_options.cpp` includes `app/crt/app_name.h` and `app/crt/bundled_extension.h` after line 46. In the options window's `installExtension`, in its loop over the installed extensions, after line 2050, the `continue` for an extension with another name: when `crt::is_bundled_extension(ext->path())`, show this alert and return without installing:

```cpp
ui::Alert::show(fmt::format("{}<<{} comes with {} {}, made for its live view, and loads no other copy.||&OK",
                            ext->displayName(), crt::app_name(), ext->displayName(), ext->version()));
```

#### Identity: the window title, the app menu, the About box, and its status bar

Each of these files includes `app/crt/app_name.h`, guarded, after its `#include "ver/info.h"`: `app.cpp` after line 74, `app_menus.cpp` after line 35, `cmd_about.cpp` after line 16, and `status_bar.cpp` after line 49.

- `App::updateDisplayTitleBar`, after line 794: `defaultTitle = crt::app_title();`
- `AppMenus::createNativeMenus`, after lines 893, 919, and 922: the About, Hide, and Quit items' `text` become `"About " + crt::app_name()`, `"Hide " + crt::app_name()`, and `"Quit " + crt::app_name()`.
- `AboutCommand::onExecute`, after line 46: `window.setText("About " + crt::app_name())`, `window.title()->setText(crt::app_title())`, and `window.crtBuild()->setText(fmt::format("A custom build of Aseprite v{}", crt::aseprite_version()))`.
- `data/widgets/about.xml`, after line 11, the Open Source Projects link: a horizontal `<separator>`, `<label text="" id="crt_build" />`, `<label text="with a live CRT view" />`, `<label text="View > CRT Monitor... (Ctrl+Shift+M)" />`, and `<link text="angelday.github.io/crt-monitor" url="https://angelday.github.io/crt-monitor/#aseprite" />`. Aseprite generates the About window's C++ class from this file, which gives it `crtBuild()`.
- `AboutStatusBar`'s constructor, after line 70: `m_label.setText(fmt::format("{} {} by ", get_app_name(), crt::aseprite_version()))`, so the About box doesn't show the `-dirty` and `-dev` a Git checkout adds to Aseprite's version.

### New Files in `src/app/crt/`

| File | What it is |
|---|---|
| `app_name.h`, `app_name.cpp` | The app's name and version, and Aseprite's release |
| `bundled_extension.h`, `bundled_extension.cpp` | Where the app's own copy of the extension is, which scripts are its, and where its preferences go |
| `monitor_frame.h`, `monitor_frame.cpp` | The CRTDisplayKit wrapper, C++20, the only code that includes CRTDisplayKit |
| `monitor_view.h`, `monitor_view.cpp` | The composite, the render thread, navigation, and the `MonitorView` widget |
| `mac_presenter.h`, `mac_presenter.mm`, `mac_drawing.h` | The macOS native view |
| `monitor_probe.cpp` | Checks that need no window |

Every file but the probe's is in `namespace app::crt`. The `.cpp` files in `app-lib` begin with Aseprite's usual `#ifdef HAVE_CONFIG_H` / `#include "config.h"`; `monitor_frame.cpp` and `mac_presenter.mm` belong to `crt-preview` and don't.

#### `app_name.h`, `app_name.cpp`

```cpp
std::string app_name();          // ASEPRITE_CRT_NAME, "Aseprite CRT"
std::string app_title();         // "Aseprite CRT v2.1", or the name alone when ASEPRITE_CRT_VERSION is empty
std::string aseprite_version();  // get_app_version() without a trailing "-dev" or "-dirty", removed in that order
```

`ASEPRITE_CRT_NAME` and `ASEPRITE_CRT_VERSION` are defined for this file alone. `get_app_version()` itself keeps its suffixes, since scripts and logs read it.

#### `bundled_extension.h`, `bundled_extension.cpp`

```cpp
extern const char* const kBundledExtensionName;          // "crt-monitor", the extension's package name
const std::string& bundled_extension_path();             // the app's own copy, canonical, or empty
bool is_bundled_extension(const std::string& path);
bool is_inside_folder(const std::string& file, const std::string& folder);
bool is_bundled_extension_script(const std::string& script);
std::string bundled_extension_preferences();
```

- `bundled_extension_path()` is computed once: the folder of `base::get_app_path()`, then `../Resources/data/extensions/crt-monitor` on macOS or `data/extensions/crt-monitor` elsewhere. It is that folder's `base::get_canonical_path` when the folder holds a `package.json`, and empty otherwise.
- `is_bundled_extension(path)`: there is a bundled copy and the path's canonical path equals it.
- `is_inside_folder(file, folder)`: both canonical paths resolve, the file's is longer than the folder's by more than one character, it starts with the folder's, and the next character is a path separator. A missing file, the folder itself, and a sibling folder whose name starts with the folder's name are not inside.
- `is_bundled_extension_script(script)`: there is a bundled copy and the script is inside it.
- `bundled_extension_preferences()`: `ResourceFinder` with `includeUserDir("extensions")` and `getFirstOrCreateDefault()`, as `Extensions` finds the user's extensions folder, normalized, with a trailing `.` component dropped, then `crt-monitor/__pref.lua` inside it.

#### `monitor_frame.h`, `monitor_frame.cpp`: CRTDisplayKit as the Helper Runs It

The header stays C++17 for Aseprite:

```cpp
struct MonitorSettings {
  bool mame = false;
  int scale = 2;
  bool trueAspect = true;
  bool doubleWidth = false;
  bool managedPalette = false;
  int viceBrightness = 1000;
  int viceContrast = 1250;
  int viceSaturation = 1250;
  std::string viciiModel = "8565";
  std::string pixelAspect = "square";
  bool curvature = false;
  double mameBrightness = 1;
  double mameContrast = 1;
  double mameSaturation = 1;
  bool laced = false;
  bool operator==(const MonitorSettings&) const;  // every field
  bool operator!=(const MonitorSettings& other) const { return !(*this == other); }
};
// RGBA bytes with straight alpha, rows top first.
struct RGBAImage { int width = 0; int height = 0; std::vector<uint8_t> rgba; bool operator==(const RGBAImage&) const; };
struct MonitorSource { RGBAImage image; bool raw = false; std::string reason; };
struct RenderedFrame { RGBAImage image; int pointWidth = 0; int pointHeight = 0; };

MonitorSource prepareMonitorSource(const RGBAImage& composite, const std::vector<uint8_t>& indices,
                                   int transparentIndex, const MonitorSettings& settings);
void rawPreviewSize(int width, int height, const MonitorSettings& settings, int& outWidth, int& outHeight);
RenderedFrame renderLikeHelper(const RGBAImage& source, const MonitorSettings& settings, int backingScale);
std::vector<uint8_t> indexedLikeHelper(const RGBAImage& source);
RGBAImage displayPaletteLikeHelper(const MonitorSettings& settings);
void splitLacedPhases(const RGBAImage& intent, RGBAImage& even, RGBAImage& odd);
RGBAImage blendLacedPhases(const RGBAImage& first, const RGBAImage& second);
inline bool rendersSlowly(const MonitorSettings& settings) { return settings.mame; }
```

The functions that call CRTDisplayKit throw `std::runtime_error`, converting any other exception into one. The implementation includes `crtdisplaykit/C64Import.hpp`, `CRTGeomDeluxe.hpp`, `CRTRenderer.hpp`, and `VICE.hpp`.

`prepareMonitorSource` does what the extension does to a composite before it saves the helper's input, in this order:

1. MAME: the composite as it is, never doubled; the helper draws any picture in its own colors over black.
2. VICE: in a copy, a fully transparent pixel becomes opaque black. The first partly transparent pixel makes the frame raw, with the reason `partial transparency at <x>,<y>`.
3. Otherwise, more than 16 distinct colors in the copy make it raw, with the reason `<n> colors (max 16)`, where `n` counts every distinct color.
4. Otherwise, with `managedPalette` and an index for every pixel, each index, with `transparentIndex` taken as 0, becomes its color in CRTDisplayKit's `canonicalPalette()`, opaque. An index above 15 makes the frame raw, with the reason `palette entries beyond the 16 C64 colors`.
5. The image is the composite when raw, and the opaque copy otherwise. With `doubleWidth`, every pixel is repeated once across.

`rawPreviewSize`: `width * scale` by `height * scale`. With `trueAspect`, the width becomes `ceil(float(width * float(0.93650794)))`, multiplied in 32-bit floats as VICE's window does.

`renderLikeHelper` is `crtdisplaykit --render` as the extension runs it, which is `runRender` in CRTDisplayKit's `Cpp/CLI/CLI.cpp`:

1. Premultiply the source as CRTDisplayKit's PNG decoder does: for each pixel with alpha below 255, each color channel becomes `(c * alpha + 127) / 255` in integers.
2. MAME: the picture is `CRTPicture::rgb(CRTRGBImage(width, height, rgba, aspect))`, where `aspect` is the `CRTPixelAspect::presets()` entry whose `name` is `pixelAspect`; an unknown name throws `unknown pixel aspect <name>`.
3. VICE: run `C64ImageImportAnalyzer::analyze(rgba, width, height)`. When the result isn't a `C64PaletteMappingProposal`, or is one whose `hasC64Colors()` is true, the picture is C64 art: the analysis's `C64IndexedImage`, or the proposal's `acceptedImage()`. A `C64ImportError` of kind `tooManyColors` or `partiallyTransparentPixel` means it isn't; any other is rethrown. C64 art with a fully transparent pixel throws `cannot render an image with transparency`; otherwise the picture is `CRTPicture::c64(image)`. Anything else is `CRTPicture::rgb(CRTRGBImage(width, height, rgba))`, its own colors with square pixels, through VICE.
4. The renderer is `CRTRenderer::crtGeomDeluxe(settings)` for MAME, from a `CRTGeomDeluxeSettings` with `curvature` and with saturation, contrast, and brightness each checked against `CRTGeomDeluxeSettings::range(setting)` (outside it throws `CRT-Geom Deluxe color setting out of range`) and set only when not 1. For VICE it is `CRTRenderer::vice(settings)`, from a default `VICESettings` with `brightness`, `contrast`, `saturation`, and `model = viciiModel(name)`; an unknown model throws `unknown VIC-II model <name>`.
5. The output is `CRTDisplayOutput::squarePixels(scale)` for VICE without `trueAspect`, and `CRTDisplayOutput::presentation(scale)` otherwise.
6. The size in points is `renderer.renderedSize(output, picture, 1)`, and the image is `renderer.render(picture, output, backingScale)`.

`indexedLikeHelper` premultiplies the same way, takes the indices of the analysis's indexed image as above, and sets 16 wherever the source's alpha is 0. `displayPaletteLikeHelper` is `runPalette`: the VICE settings' `displayPalette()`, 16 colors, drawn as a 256 x 20 opaque image of 16-pixel-wide swatches.

`splitLacedPhases` gives both phases the intent's size, transparent to start. For each row and each column `x`, the phase for `x`'s parity (even or odd) takes the intent's pixel at `x` and, when `x + 1` is inside, at `x + 1`; the odd phase's column 0 is the intent's column 0. So the even phase pairs columns `2k` and `2k + 1` from column `2k`, and the odd phase pairs `2k + 1` and `2k + 2` from column `2k + 1`.

`blendLacedPhases` throws `the laced phases differ in size` for different sizes. It is the extension's `laced.blend`, with this lookup table, built once:

```cpp
linear[v] = c <= 0.04045 ? c / 12.92 : pow((c + 0.055) / 1.055, 2.4);          // c = v / 255.0
average  = (linear[a] + linear[b]) / 2;
encoded  = average <= 0.0031308 ? average * 12.92 : 1.055 * pow(average, 1 / 2.4) - 0.055;
mix[a][b] = uint8_t(floor(encoded * 255 + 0.5));
```

The blend starts as a copy of the first phase. A pixel whose four bytes are the same in both phases stays as it is; otherwise its red, green, and blue are `mix[first][second]` and its alpha the first phase's. `mix[0][255]` is 188, and `mix[v][v]` is `v`.

#### `monitor_view.h`, `monitor_view.cpp`: Composite, Render Thread, Navigation, and Widget

```cpp
struct MonitorComposite {
  RGBAImage rgb;
  std::vector<uint8_t> indices;        // only for a managed palette, when no reference cel changes the frame
  int transparentIndex = 16;
  std::optional<RGBAImage> detail;     // only for an unprocessed frame's reference detail
};
MonitorComposite composeMonitorFrame(const doc::Sprite* sprite, doc::frame_t frame,
                                     const std::set<doc::ObjectId>& excluded,
                                     const MonitorSettings& settings, Editor* editor = nullptr);
RGBAImage rawPreview(const MonitorSource& source, const MonitorSettings& settings);
```

The visible reference cels are found by walking the sprite's layers: a layer counts when it is visible and not excluded; a group is walked into; a reference layer's cel at the frame is visited.

A render for the monitor is a `render::Render` with `setNewBlend(true)`, `setComposeGroups(Preferences::instance().experimental.composeGroups())`, and, when layers are excluded, a layer filter that rejects them. With an editor it also composites what that editor shows before the document does. When `Editor::renderEngine().previewImage()` holds a layer of this sprite at this frame, the render's `setPreviewImage` gets that layer, frame, tileset, position, and blend mode. Its image is `ExpandCelCanvas::wholeDestCanvas(image)`, or the preview image itself when that returns `nullptr`. When the document's `extraCel()` has a type other than `render::ExtraType::NONE` and the editor shows this sprite, `setExtraImage` gets its type, cel, image, and blend mode, with the editor's layer and frame.

`composeMonitorFrame`:

1. With visible reference cels, the render's cel source replaces a reference layer's own cel image: when its size differs from `cel->bounds()`, the integer place on the canvas, it is resized there with `doc::algorithm::resize_image` and `RESIZE_METHOD_NEAREST_NEIGHBOR`, keeping its mask color, and its bounds become that place.
2. `rgb`: an RGB image of the sprite's size cleared to 0, rendered with `renderSprite` and `setRefLayersVisiblity(true)` when there are reference cels.
3. A managed palette (`managedPalette` and not MAME) on an indexed sprite also needs to know whether the references change the picture: the frame rendered again with the references hidden is compared with `rgb` (`doc::is_same_image`).
4. `indices`: for a managed palette on an indexed sprite whose references change nothing, the frame rendered into an indexed image whose transparent index is 16, cleared to 16, row by row.
5. `detail`: with reference cels, compute the detail zoom below. When it is above 0 and `prepareMonitorSource` makes the frame raw, render the frame again with the references visible and `setProjection(render::Projection(doc::PixelRatio(ratio, 1), render::Zoom(zoom, 1)))`, where `ratio` is 2 with `doubleWidth` and 1 otherwise, into an RGB image `width * ratio * zoom` by `height * zoom` cleared to 0, then drawn over black: each channel premultiplied as above, alpha 255.

The detail zoom is computed over the visible reference cels whose image is wider or taller than `cel->bounds()`. Their density is the largest of `image.width / (boundsF.width * ratio)` and `image.height / boundsF.height`. The zoom is `min(ceil(density - 1e-9), int(sqrt(4194304 / (width * ratio * height))))`, kept only when it is above `scale` and 0 otherwise.

`rawPreview` resizes the source to `rawPreviewSize` with `resize_image` and nearest neighbor, as the extension's `Image:resize` does, then draws it over black as above.

`RenderWorker` owns one thread and one waiting job, which a new job replaces:

```cpp
struct Job { RGBAImage source; MonitorSettings settings; int backing = 1; uint64_t serial = 0; };
struct Result { RenderedFrame frame; RGBAImage second; RGBAImage blend; int backing = 1; uint64_t serial = 0;
                bool draft = false; std::string error; };
explicit RenderWorker(std::function<void(Result)> deliver, int idleDelayMs = 150);
static void render(const RGBAImage& source, const MonitorSettings& settings, int backing, Result& result);
void submit(Job job);
```

- `render`: without `laced`, or for MAME, `frame` is `renderLikeHelper(source, settings, backing)`. For a laced picture, it splits the source, renders the even phase into `frame` and the odd phase into `second`, and blends them into `blend`.
- The thread takes the waiting job. For a slow renderer at a backing above 1, it first renders and delivers a draft at backing 1. It then waits up to the idle delay, 150 ms, and skips the full frame when a newer job arrives in that time. Otherwise it renders the full frame. An exception becomes `error`. `deliver` runs on the worker's thread, and the destructor stops and joins it.

`MonitorZoom` has the steps `1, 1.25, 1.5, 1.75, 2, 3, 4, 5, 6, 8, 12, 16, 24, 32`, relative to the render's own size. It starts at step index 0 with an internal scale of 1.

- `fromStep(index)` clamps the index to the list and sets the internal scale to that step's scale.
- `fromScale(scale)` clamps the internal scale to `[1, 32]` and selects the nearest step. At a midpoint it selects the smaller step, so the first pinch step appears once the internal scale passes 1.125.
- `step()` returns the zero-based index, `scale()` returns its scale, and `internalScale()` returns the accumulated scale used by pinch gestures.

`MonitorNavigation` keeps a `MonitorZoom zoom` and the picture point under the view's center, in points.

- `reset(picture)`: zoom 1, center the picture's middle.
- `pictureRect(view, picture)`: `x = round(view.w / 2 - center.x * z)`, `y = round(view.h / 2 - center.y * z)`, width and height `max(1, round(picture * z))`, where `z = zoom.scale()`.
- `zoomAt(zoom, point, view)` keeps the picture point under `point` where it is.
- `zoomTo(zoom, point, view, picture)` stores a new zoom at the same step without moving the picture, so a pinch builds up in the internal scale. When the step changes, it calls `zoomAt` followed by `clamp`. It returns whether the step changed.
- `panBy(delta, picture, view)`: the center moves by `-delta / z`, then `clamp`.
- `centerOn(point, picture, view)`: center the point, clamp, and return whether the center moved.
- `picturePoint(spritePoint, sprite, picture)`: scaled by `picture / sprite` on each axis.
- `clamp` follows `Editor::calcExtraPadding`, per axis, with `half = view / (2 * z)`. When `picture * z > view / 2`, the center stays within `[0, picture]`; otherwise within `[picture - half, half]`.

`MonitorView : ui::Widget, DocObserver, EditorObserver`, constructed as `MonitorView(Doc* doc, Editor* source, const gfx::Size& points)`:

- `Type()` registers a widget type once. The view observes the document and the source editor, and starts at its frame. A 20 ms timer drives the flicker where there is no native view, and a 50 ms timer retries a composite when the document is locked. The worker delivers through `ui::execute_from_ui_thread`, guarded by a weak pointer the destructor clears.
- Every document change the view observes calls `changed()`: general updates, pixels (sprite, image, and exposed), the palette, layer visibility, opacity, blend mode, restacking, layers and cels added or removed, cels moved, copied, or changed in frame, position, opacity, or z-index, the sprite's size, pixel format, and transparent color. `changed()` marks the view dirty and repaints it while `live`. Closing the document detaches it. Destroying the source editor keeps its frame and forgets the editor.
- `configure(settings, excluded, live, refresh, frame, points, flicker)` stores the settings, the excluded ids, `live`, the size of the extension's own render (`points`), and the frame, which is used only without a source editor. A `refresh` adds up until the next composite. A change of `flicker` calls `showLaced()` at once, without rendering. It always marks the view dirty.
- `update()` runs from `onPaint`, when the view is dirty or the backing scale changed:
  1. It composites under `DocReader(doc, 0)`, which never waits; a locked document starts the retry timer.
  2. The frame is the source editor's, or the stored one, clamped to the sprite's frames. While `live`, the stroke comes from the source editor, or from the active editor when it shows this document.
  3. A composite, settings, and backing scale that are all unchanged render nothing.
  4. Otherwise it prepares the source. A raw frame shows its detail at `rawPreviewSize` in points, or its `rawPreview`, at backing 1. The very first picture renders synchronously, so the monitor opens with it, and later ones go to the worker with a new serial.
- A delivered result older than the frame on screen, or one with an error, is dropped; an error is logged. `showFrame` keeps the phases and blend. When the size in points changes, it scales the center by the new size over the old and calls `geometryChanged()`. It ends with `showLaced()`.
- `showLaced()`: for a laced picture, with Flicker the picture is the first phase and the alternate the second; without it the picture is the blend and there is no alternate. On macOS the native view alternates them. Elsewhere the 20 ms timer toggles which of the two `onPaint` draws, and stops without an alternate.
- `repaintOverlay()` makes an RGBA surface the size of the visible part of the picture, clears it, and emits `PaintOverlay(GraphicsContext(surface, 1), geometry)` with the widget's font. The geometry is the picture's rectangle relative to that part, with `scaleX` and `scaleY` the picture's size over the size of the extension's render. `geometryChanged()` clamps, repaints the overlay, and invalidates.
- `ZoomChanged(double scale)` carries the displayed scale after pinch or wheel changes step and after `resetZoom()`.
- `onSizeHint`: the extension's render size divided by the UI scale, rounded up. `onResize` calls `geometryChanged()` and follows the editor.
- `onPaint` fills the widget black and draws the picture, or the alternate when it is showing, with nearest sampling into the picture's rectangle converted from points to UI pixels (origin rounded down, far edge rounded up). The overlay goes over it, `SrcOver`. On macOS the first paint creates the native view and connects `ui::beforeDisplayFlip()` to `syncPresenter()`.
- `syncPresenter()` hides the native view when there is no picture, or the widget is hidden, outside a parented window, or without a native window. Otherwise the clips are the widget's drawable region with `kCutTopWindows`, minus the display's other layers (the software cursor), in device points and intersected with the picture's rectangle. It calls `show` with the window's native handle, the picture, the alternate, both rectangles, the overlay, and the clips.
- Input:
  - Any mouse button drags the picture, with the mouse captured. A drag that moves the picture turns Center off and emits `CenterChanged(false)`.
  - The wheel's action is chosen as `StateWithWheelBehavior::onMouseWheel` chooses it: the Zoom quick tool zooms; with customized wheel shortcuts, their action, or a vertical scroll for a precise wheel without "zoom with slide"; Alt does nothing here (colors); with "zoom with wheel" and a plain wheel, Ctrl does nothing here (brush, frame), a horizontal delta or Shift scrolls across, and anything else zooms; with "zoom with slide" and a precise wheel, Ctrl does nothing, a mostly horizontal delta scrolls across, Shift scrolls down, and anything else zooms; otherwise Ctrl zooms and anything else scrolls, across for a horizontal delta or Shift.
  - Wheel zoom uses `MonitorZoom::fromStep(step - int(dz))`. Scale a precise `dz` by 1/1.5 and clamp it to ±1 before converting it to an integer. The zoom anchors to the pointer, or to the view's middle with "zoom from center with wheel".
  - A plain wheel scrolls a tenth of the widget's size per notch.
  - A pinch zooms to `MonitorZoom::fromScale(s + s * magnification)`, where `s` is the internal scale. It uses the same anchor rule as wheel zoom.
  - The cursor is the scroll cursor while dragging and the arrow otherwise.
- Center follows `PreviewEditorWindow`: with Center on, the view centers on the exact middle of the editor's `getVisibleSpriteBounds()` minus its `mainTilePosition()`, mapped to picture points. It does so when the source editor scrolls or changes frame or layer, when the view resizes, and when Center turns on.

#### `mac_presenter.h`, `mac_presenter.mm`, `mac_drawing.h`: the macOS Native View

```cpp
int backingScale(void* window);   // max(1, round(NSWindow.backingScaleFactor))
class MacPresenter {
public:
  explicit MacPresenter(std::function<void()> backingChanged);
  void hide();
  void show(void* window, const os::SurfaceRef& picture, const os::SurfaceRef& alternate,
            const gfx::Rect& pictureRect, const os::SurfaceRef& marks, const gfx::Rect& marksRect,
            const std::vector<gfx::Rect>& visible);   // top-left-origin points in the native window
};
CGImageRef createPreviewImage(os::Surface& surface);
void paintPreview(CGContextRef context, const gfx::Rect& area, CGImageRef picture, const gfx::Rect& pictureRect,
                  CGImageRef marks, const gfx::Rect& marksRect, const std::vector<gfx::Rect>& clips);
```

- The native view is a layer-backed `NSView` subclass that ignores the mouse (`hitTest:` returns `nil`) and isn't an accessibility element. It is added to the window's `contentView` and framed to the union of the visible rectangles, converted from top-left to AppKit coordinates.
- `createPreviewImage` makes a `CGImage` from the Skia surface's bitmap with `SkCreateCGImageRefWithColorspace` and sRGB. `show` makes new images only for surfaces that changed, and hides the view when there is nothing visible.
- `drawRect:` clears, clips to the visible rectangles, fills black under the picture's rectangle, and draws the picture, or the alternate when it is showing, then the marks over it. An image drawn larger than its pixels uses no interpolation; one drawn smaller uses high interpolation.
- With an alternate and a window, a `CADisplayLink` from `[NSView displayLinkWithTarget:selector:]`, which needs macOS 14, runs on the main run loop in its common modes. Each tick shows the alternate when `floor(targetTimestamp / 0.02)` is odd. The link stops when there is no alternate or no window, and leaving the window releases it.
- A change in the window's backing properties calls `backingChanged`, which marks the view dirty, so it renders again at the new scale.

#### `monitor_probe.cpp`

A command-line program that runs the checks under [The Probe](#the-probe), prints `PASS` or `FAIL` and the check's name for each, then `<n> failed`, and exits with 1 when any failed.

### The Lua API in Detail

The settings reader takes a table, or the `dialog:crtmonitor` table itself. A missing field keeps its `MonitorSettings` default:

| Field | Type | Meaning |
|---|---|---|
| `emulation` | string | `"MAME"` selects MAME; anything else is VICE |
| `scale` | integer | 2 or 3; anything else raises `CRT monitor scale must be 2 or 3` |
| `trueAspect`, `doubleWidth`, `managedPalette`, `laced` | boolean | Lua truth; `laced` is always off for MAME |
| `vice.brightness`, `vice.contrast`, `vice.saturation` | integer | VICE's resource scales, such as 1000 and 1250 |
| `vice.model` | string | A VIC-II model CRTDisplayKit's `viciiModel` knows, such as `"8565"` or `"6569R1"` |
| `mame.pixelAspect` | string | A `CRTPixelAspect` preset name, such as `"square"` or `"snes"` |
| `mame.curvature` | boolean | |
| `mame.brightness`, `mame.contrast`, `mame.saturation` | number | |
| `exclude` | array of integers | Layer ids to leave out |

An image argument becomes the pixels the extension would save as the helper's input. An RGB image is used as it is. An indexed image goes through the given palette, and an index outside it, or any index without a palette, becomes opaque black. A grayscale image becomes gray with its alpha.

- `CRTMonitor.render(image, settings [, palette])` returns an RGB `Image` in sRGB, the helper's render at backing 1.
- `CRTMonitor.indexed(image [, palette])` returns an indexed `Image` of the canonical indices, 0 to 16.
- `CRTMonitor.palette(settings)` returns the 256 x 20 swatches as an RGB `Image` in sRGB.
- `CRTMonitor.source(sprite, frame, settings)` takes a 1-based frame. It composites without an editor, prepares the source, and returns an RGB `Image` without a color space, as the extension's own `Image()` has, then `raw`, `reason`, and, for a raw frame with detail, the detail image.
- A failure in CRTDisplayKit raises `crtdisplaykit: <message>`.

`dialog:crtmonitor { ... }`:

- `id`: required string.
- `width`, `height`: the size of the extension's own 2x render, in points, which the view starts at and maps the marks from.
- `live`: default `true`. `refresh`: default `false`. `frame`: 1-based, used only when no editor drives the view. `lacedFlicker`: default `true`. `exclude`, and the settings.
- An `id` the dialog already holds must be a `MonitorView`, otherwise it raises `Given id="<id>" belongs to another widget`. That view is reconfigured; then `resetZoom = true` resets its zoom, and a given `center` sets Center. The method returns the dialog.
- A new view needs `sprite`, otherwise it raises `CRT monitor requires a sprite`. Its source editor is the active editor when it shows the sprite's document. It is configured with `refresh = true`, and a given `center` sets Center.
- `oncenter`, through the dialog's usual signal connection, gets an event whose `center` is `false` when a drag turns Center off.
- `zoomLabel` is an optional string on creation. Connect `ZoomChanged` to look up that label by id and set its text to the scale times 100 followed by `%`. Set the widget text directly so updating the readout preserves the view's bounds and zoom anchor. The extension adds the label beside **Default zoom**, initially `100%`, when `CRTMonitor.zoomLabel` is true.
- `onpaint` gets an event with `context`, a `GraphicsContext` over the visible part of the picture, and `viewport = { x, y, width, height, sourceX = 0, sourceY = 0, scaleX, scaleY }`, which maps the extension's render pixels to context pixels.
- The view is added to the dialog as any widget is (`Dialog_add_widget`).

`dialog:column { id, visible, ... }` needs a widget in the current row, otherwise it raises `Dialog:column{} goes beside a widget in the same row`. A second column before `endcolumn` raises `Dialog:column{} needs Dialog:endcolumn() before another column`. It makes a non-expansive `ui::Grid(2, false)`. An `id` registers the grid with the dialog's data widgets, so `dialog:modify { id = ..., visible = ... }` shows and hides it, and the usual widget flags apply. It remembers the row and the dialog's grid, then makes the column the current grid with no current row, so each widget that follows takes a row of its own. `dialog:endcolumn()` adds the column to the remembered row, restores the dialog's grid, and starts a new row. Both return the dialog.

### Building

Configure after the changes are in place, then build:

```sh
cmake -S aseprite -B build -G Ninja \
  -DCMAKE_MAKE_PROGRAM=<ninja> \
  -DCMAKE_BUILD_TYPE=Release \
  -DCMAKE_OSX_ARCHITECTURES=<arm64 or x86_64> \
  -DCMAKE_OSX_DEPLOYMENT_TARGET=14.0 \
  -DCMAKE_POLICY_VERSION_MINIMUM=3.5 \
  -DCMAKE_C_FLAGS=-w -DCMAKE_CXX_FLAGS=-w \
  -DLAF_BACKEND=skia \
  -DSKIA_DIR=<skia> \
  -DSKIA_LIBRARY_DIR=<skia>/out/Release-<arm64 or x64> \
  -DSKIA_LIBRARY=<skia>/out/Release-<arm64 or x64>/libskia.a \
  -DCRTDISPLAYKIT_DIR=<CRTDisplayKit>/Cpp \
  -DASEPRITE_CRT_NAME="Aseprite CRT" \
  -DASEPRITE_CRT_VERSION=<the version in Aseprite/Extension/src/package.json>
ninja -C build aseprite
ninja -C build crt-monitor-probe && build/bin/crt-monitor-probe
```

- macOS 14 is the deployment target because the native view's display link needs it.
- CMake 4 needs the policy minimum for the older projects Aseprite carries.
- Warnings are off because they all come from Aseprite's code and the libraries it carries, and would bury a real error in the log.

The build makes `build/bin/Aseprite.app`, without an icon and without the extension.

### The Extension Package and Its Helper

Build the helper from the same CRTDisplayKit with SwiftPM:

```sh
swift build --package-path <CRTDisplayKit> -c release --product crtdisplaykit --scratch-path <helper-build>
swift build --package-path <CRTDisplayKit> -c release --scratch-path <helper-build> --show-bin-path
```

Lay out the extension as `Aseprite/Scripts/package-release.sh` lays out a release package, without `SOURCE.txt`, since the app isn't distributed:

```text
crt-monitor/
  package.json  crt-monitor.lua  c64-bitmap.lua  crtdisplaykit-helper.lua   from Aseprite/Extension/src/
  crt-monitor.aseprite-keys        without the lines marked <!-- angelday -->
  README.txt                       Aseprite/Extension/README.txt
  samples/*.png                    Aseprite/Extension/Distribution/samples/
  licenses/GPL-2.0.txt             CRTDisplayKit's LICENSE
  licenses/MIT.txt                 Licenses/MIT.txt
  bin/macos/crtdisplaykit          and every *.bundle beside it in the bin path
```

The personal angelday edition keeps the marked key bindings and switches `local angeldayFeatures = false` to `true` in its copy of `crt-monitor.lua`, as [ANGELDAY.md](Extension/src/ANGELDAY.md) describes.

### The App

Make Aseprite CRT from a copy of `build/bin/Aseprite.app`, never the build's own:

1. Copy it to `Aseprite CRT.app` with `ditto`.
2. Add the icon as `Contents/Resources/AsepriteCRT.icns`. It is Aseprite's own `data/icons/hd/asehd.png`, read from the checkout, recolored, so Aseprite's picture never enters this repository. Every pixel with alpha 250 or more is mapped by its luminance, `0.2126 r + 0.7152 g + 0.0722 b` on 0 to 1 sRGB values, onto a ramp interpolated linearly between `#2e0f22` at 0, `#7a335c` at 0.38, `#e85c98` at 0.57, and `#ffd6e7` at 1; other pixels keep their colors. It is scaled with high interpolation to 16, 32, 128, 256, and 512 points at 1x and 2x, and packed with `iconutil`.
3. Copy the extension to `Contents/Resources/data/extensions/crt-monitor/`.
4. In `Contents/Info.plist`, set `CFBundleIdentifier` to an identifier of your own (the private build uses `com.plastik.crtmonitor.aseprite`), `CFBundleName` and `CFBundleDisplayName` to `Aseprite CRT`, and `CFBundleIconFile` to `AsepriteCRT`. Add `CRTMonitorNativeVersion` with the extension's version, for an updater to compare.
5. Sign it ad hoc for this Mac, the helper first since it is inside: `codesign --force --sign - <app>/Contents/Resources/data/extensions/crt-monitor/bin/macos/crtdisplaykit`, then `codesign --force --sign - <app>`. Check it with `codesign --verify --strict <app>`.

Aseprite finds its user folder by name, `~/Library/Application Support/Aseprite`, never by bundle identifier, so Aseprite CRT and a regular Aseprite share their settings and the extensions installed there, of which Aseprite CRT skips any CRT Monitor.

### Installing

Wait until the installed copy isn't running. Copy the new app beside it under a temporary name, remove the old one, and rename the new one into place, in `/Applications`, or `~/Applications` when `/Applications` isn't writable. Then register it with LaunchServices: `lsregister -f <app>`, from `CoreServices.framework/Frameworks/LaunchServices.framework/Support/`. Nothing in the user folder or `aseprite.ini` needs to change.

## Checking It

None of these checks opens a window. All of them pass for the private implementation.

### The Probe

`build/bin/crt-monitor-probe` must report `0 failed`. It checks:

- **Backing scales.** For VICE and MAME, at 2x and 3x, with true and square aspect, on a 320 x 200 picture of 4 x 8 black and white cells:
  - at backing 1 the pixels are the points;
  - at backing 2 the points stay and the pixels double;
  - for VICE, `rawPreviewSize` equals the render's points.
- **The render thread:**
  - MAME at backing 2 delivers a 1x draft and then the full frame, no sooner than 150 ms later;
  - of two quick jobs only the newer gets a full frame;
  - VICE delivers the full frame at once;
  - a bad VIC-II model delivers an error;
  - a laced job delivers both phases, each equal to `renderLikeHelper` of the split phase, and their blend, which differs from the first phase;
  - a picture that isn't laced has no second phase or blend.
- **Laced pictures:**
  - on a 5 x 2 picture the phases split as `laced.split` does and reconstruct the intent;
  - black and white blend to 188 with the first phase's alpha, and a shared pixel stays;
  - every equal pair of channels blends to itself.
- **Script access.** With a temporary folder named `crt-monitor`:
  - a script inside it is inside, also by a path through `..` and `.`;
  - a sibling folder starting with the same name isn't;
  - a missing file and the folder itself aren't;
  - the probe, carrying no extension, trusts no script.
- **The stroke canvas.** For a 4 x 2 cel at (2, 1) on an 8 x 4 canvas with the tool loop's valid area at (3, 1, 2, 2):
  - `wholeCanvas` holds the tool loop's pixels in that area, the cel's elsewhere, and transparency outside the cel;
  - for a new cel, the canvas stays transparent;
  - `wholeDestCanvas` of any other image is `nullptr`.
- **Navigation:**
  - a 600 x 400 picture opens centered in an 800 x 500 view at (100, 50);
  - zooming to 2x keeps the point under the pointer;
  - the zoomed picture pans until a corner reaches the view's center, at (400, 250) and (-800, -550);
  - accumulated pinch scale crosses from 1× to 1.25× just above 1.125;
  - pinching to zoom out at 1× keeps both scales at 1;
  - repeated 5% pinch increments pass through 1.25×, 1.5×, 1.75×, and 2×;
  - the zoomed picture pans, and zooming back out returns to the render's size;
  - wheel zoom steps through 1× → 1.25× → 1.5× → 1.75× → 2× → 3×;
  - zoom stops at 32× and further pinch magnification does not accumulate;
  - a fitting picture pans, to (80, 40), until its corner reaches the view's center at (300, 200);
  - a 200 x 100 picture in a 600 x 400 view stops at (400, 300) and (0, 0);
  - a canvas point maps into the picture;
  - Center leaves a whole fitting picture where it is, follows the editor at zoom 1 and zoomed in, moves nothing for the same middle, and brings the canvas corner to the view's center;
  - a larger window keeps the picture centered.
- **The native view's drawing.** On macOS, an 8 x 4 red picture with a green mark pixel, drawn at backing 2 into a 10 x 5 area with a clip: black, red, and green fall in exactly the expected device pixels, and nothing is drawn outside the clip.

### The Parity Script

The parity script drives the real extension through each kind of document twice, live and through the helper, and compares what each produced. The private implementation's version has 591 checks; a new implementation can write its own to this description.

How it runs:

- It runs in the built Aseprite, `build/bin/Aseprite.app`, which carries no extension:

  ```sh
  ASEPRITE_USER_FOLDER=<empty folder> <Aseprite.app>/Contents/MacOS/aseprite -b \
    --script-param plugin=<extension folder> --script-param capture=<empty folder> \
    --script-param picture=<a 320 x 200 C64 picture> --script live-parity.lua
  ```

  The extension folder holds `package.json`, `crt-monitor.lua`, `c64-bitmap.lua`, `crtdisplaykit-helper.lua`, and `bin/macos/` with a helper from the same CRTDisplayKit. The picture is `Aseprite/Extension/Distribution/samples/flimbos-quest-c64.png`.
- The extension does nothing without a UI, so the script wraps `app` in a proxy whose `isUIAvailable` is true. It replaces `Dialog` with a stand-in that records every widget in order, its values, and every `crtmonitor` call, and has `show`, `close`, `modify`, `repaint`, `data`, and `bounds`. A `GraphicsContext` stand-in accepts every call.
- It wraps `os.execute`, so the helper runs for real while the script counts each run and copies its `input.png`, `output.pam`, `indexed.pam`, `even-output.pam`, and `odd-output.pam` aside.
- It wraps `CRTMonitor` in a recorder that keeps the last source, render, indices, and options. Setting the global to `nil` sends the extension down the helper's path.
- It loads the extension with `dofile` and calls `init { path = <extension folder>, preferences = {}, newCommand = <collects the commands> }`. It opens the monitor with the collected `C64PictureWorkshop` command's `onclick` and drives the recorded buttons, checks, and sliders through their `onclick` and `onchange`.
- It sets each document's profile directly, as the sprite property `jozsefschaffer/c64-picture-workshop` with `schema = 2`, so no setup dialog appears.

Each case opens the monitor live and checks:

- its title starts with `CRT Monitor Native v`;
- it has **Default zoom** and no **2x**, **3x**, **2x detail**, or 2:1 pixels switch, and has **Center**;
- **Refresh** runs no helper, keeps the window, and reconfigures the view once;
- the case's own expectations hold: the widths doubled, a reference shown or hidden, the detail's size and pixels, the clash layer excluded;
- the marks paint in a zoomed viewport.

Then, with `CRTMonitor` set to `nil`, **Refresh** takes the helper's path, and the case checks:

- its title starts with `CRT Monitor v`. It opens with a 100% readout beside **Default zoom**, keeps **2x**, **3x**, and **2x detail**, and has no **Center**;
- Document Info matches the live one, except that `2x render, zoomable` reads `2x detail, 2x render`;
- wheel zoom reaches 125% using the cached render. A same-size refresh keeps the zoom. At both output sizes, exporting at 125% produces the same PNG dimensions and pixels as exporting at 100%;
- an unprocessed frame runs no helper either, and its preview equals the live source resized nearest-neighbor to `rawPreviewSize`;
- a processed frame runs the helper once, and the live source equals the helper's input PNG exactly;
- the render has the helper's size and matches within the tolerance in [The Contract](#the-contract-crtmonitor-version-1);
- the indices equal the helper's exactly, and so do the clash marks.

The cases:

- **VICE on the document's own palette:**
  - Multicolor with clash checks, opened twice, the second time with the clash layer excluded;
  - Hires with square pixels, the 6569R1, and calibration 80, 140, and 60;
  - more than 16 colors, unprocessed;
  - a half-transparent layer, unprocessed;
  - a transparent canvas with one half-transparent pixel, unprocessed, then with that pixel transparent, processed.
- **MAME:** over 17 colors and the half-transparent layer, with the snes pixel aspect, curvature, and 1.1, 0.9, and 1.234; then with its defaults.
- **A managed indexed document:** opened twice, then with an index beyond the 16, unprocessed.
- **2:1 pixels:**
  - a 160-wide picture doubles to 320 whatever an old profile says, both in square pixels and with Aseprite's 2:1 pixel ratio;
  - a 320-wide picture with an old 2:1 profile doesn't double;
  - First-Time Document Setup asks only for the bitmap mode.
- **CRT options, for VICE and MAME:**
  - they dock beside the view, and Forget saved settings moves to Document Info;
  - the docked VIC-II models read `6569R1` and `8565`, and the palette is two rows of eight rectangles;
  - brightness, the VIC-II model, and curvature reach the view at once without the helper;
  - Reset calibration and Default zoom reach the view;
  - the options hide again.
- **A 3x profile:** it renders live at 2x and exports through the helper at 2x, and the profile keeps 3x.
- **The palette:** `CRTMonitor.palette` equals the helper's `--palette` exactly for three VICE configurations.
- **Center:**
  - it starts on;
  - a drag that turns it off clears the check, and the check turns it back on;
  - a document keeps it off when its monitor opens again, and another document starts with it on.
- **Reference layers:**
  - a reference covered by the artwork;
  - one shown and unprocessed, with 960 x 600 detail;
  - one under MAME;
  - a hidden one;
  - one in four of the picture's colors, reduced from 653 x 411;
  - one overhanging the canvas at -20, -15, 643 x 406;
  - an enlarged one in a group with opacity and multiply, unprocessed and without detail;
  - one with exactly four times the canvas's pixels, whose 1280 x 800 detail must hold its own pixels and the artwork as 4 x 4 blocks;
  - one capped at 2560 x 1600;
  - the 2:1 version of the four-times case;
  - a managed indexed document with a reference covered and then showing.
- **A laced picture:**
  - `CRTMonitor.laced` is true, and the monitor opens live without the helper;
  - the view gets `laced` and `lacedFlicker` and no doubled widths;
  - the monitor has Flicker and no Clashes, and Document Info says `Laced picture: Yes, flickering` and `Bitmap checks: off for laced pictures`;
  - Flicker off reaches the view at once without the helper and is saved with the profile, then on again;
  - Export makes one helper call with two 2x renders;
  - through the helper, the live first phase has the size of the helper's `even-output.pam` and matches it within the tolerance.

The script ends with the line `<n> checks, 0 failed, <m> helper calls in all`.

### The Bundled Extension, Headless

Run the made app's `Contents/MacOS/aseprite -b --script <file>` with a temporary `ASEPRITE_USER_FOLDER`. Before the run, give that folder `extensions/crt-monitor/` with:

- a `package.json` whose script's `init` writes a marker file;
- `__pref.lua` reading `return { marker = 'seed' }`.

The script prints `CRTMonitor.version` and `CRTMonitor.laced`. The run must show:

- `1` and `true`;
- no marker, since the installed copy was skipped;
- `__pref.lua` rewritten as `return {marker="seed"}`, since it was read and written in the user folder;
- no `__pref.lua` anywhere inside the app.

### At the App

Without a window Aseprite grants scripts everything without asking, so these need a person at the app:

- opening the monitor never asks for permission;
- the live view follows strokes, the brush preview, moved pixels, and typed text;
- using pinch or wheel zoom from **Default zoom** steps through 125%, 150%, 175%, and 200%. The percentage updates beside the button and returns to 100% when pressed. Panning and Center feel like they do in the Preview window;
- a laced picture flickers evenly, and Flicker switches at once;
- the CRT options dock;
- **Add Extension** with a CRT Monitor package shows the alert;
- the About box, window title, app menu, and icon show Aseprite CRT.

## Porting to Another Aseprite Release

1. Pin the new Aseprite commit, and the Skia release its `INSTALL.md` names.
2. Check the SHA-256 list. Every file that changed needs its additions placed again by the same functions, members, and lines of code, which may have moved or been renamed.
3. Build, then run the probe, the parity script, and the headless check.

Keeping the additions as data makes a port easier to read: the private build stores, for each Aseprite file, the file's SHA-256 at the pinned commit followed by `after <line> <count>` headers, each followed by the lines to add. A script places them after checking every hash, and records new edits from the checkout back into that form, refusing any edit that changes or removes one of Aseprite's lines.

Besides the anchors, the integration relies on these Aseprite internals:

- `Render::renderPlan`'s choice of cel image and bounds, `setPreviewImage`, `setExtraImage`, and `setRefLayersVisiblity`;
- `EditorRender::setPreviewImage` and `removePreviewImage`;
- `ExpandCelCanvas`'s `singleton` and its members;
- `Editor::renderEngine()`, `getVisibleSpriteBounds()`, and `mainTilePosition()`;
- `DocReader` and `LockedDocException`;
- `Dialog`'s `dataWidgets`, `hbox`, `currentGrid`, and `lastWidgetType`, and the helpers `Dialog_add_widget`, `Dialog_connect_signal`, `set_widget_flags`, `get_image_from_arg`, `get_palette_from_arg`, `get_docobj`, and `push_image`;
- `Extension`'s `m_path` and `m_plugin.pluginRef`, and `serialize_table`;
- `ask_access`'s `script`;
- `StateWithWheelBehavior::onMouseWheel` and `PreviewEditorWindow`, which the view's wheel and Center follow.

## Licenses

Aseprite's license allows compiling and modifying its source only for personal use and forbids distributing copies, so the integration can't be offered as a build; bringing it into Aseprite is Igara Studio's decision. CRTDisplayKit is GPL-2.0-or-later: the extension runs it as a separate program, and compiling it into a distributed Aseprite would need its author's permission on terms that fit Aseprite's license. Were the integration distributed with Aseprite, the bundled extension's own license notices and `SOURCE.txt`, which names the matching source for its helper, would travel with it as in every release.
