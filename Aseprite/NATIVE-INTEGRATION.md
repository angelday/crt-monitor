# CRT Monitor for Aseprite: Native Integration

This is a guide for a coding agent, or a developer, who builds Aseprite from source on a user's own computer with CRT Monitor's live view inside it. It says what to build, what has to match, where the difficulties are, and how to check each stage. It doesn't prescribe the code: Aseprite changes between releases, so read the source you have and decide where each part belongs. Read the whole guide before starting, and ask the user about anything it leaves to them.

The [CRT Monitor for Aseprite](Extension/src/README.md) extension normally renders through `crtdisplaykit`, a helper program it runs after each edit, so the monitor shows a stroke only once it is finished. With [CRTDisplayKit](https://github.com/angelday/CRTDisplayKit) compiled into Aseprite, the same picture is rendered in process and follows the stroke while it is being drawn.

The extension needs no changes. It looks for a `CRTMonitor` table in Aseprite's Lua API. When it finds one, it shows the native view; otherwise it uses the helper. Your work is the Aseprite side of that API, and an app that carries the extension inside it, so the user has nothing to install.

## What the User Gets

- The monitor follows every change as it happens: the stroke before the mouse button is released, the brush preview, pixels being moved, and text being typed.
- Pinch and wheel zoom, dragging to pan, and **Center**, which follows the editor as Aseprite's Preview window does.
- Laced pictures play live, both phases following the stroke.
- **CRT options** dock beside the picture.
- One app with the extension built in, a release of it whose helper matches the live view, and with Aseprite's icon in pink, to tell it from a regular Aseprite.

The extension still owns the window, its controls, the saved settings, the clash checks, and export. Export always goes through the helper, which is why the live picture has to match the helper's.

## Before You Start

- **License.** Aseprite's license lets people compile and modify it for their own use, not distribute the result. Build it on the user's computer, for that user, and don't upload or share the app or a modified copy of Aseprite's source. CRTDisplayKit is GPL-2.0-or-later.
- **Aseprite.** Build Aseprite v1.3.18.7, the release this integration has been done with. Take its source, with its submodules, and follow its own `INSTALL.md` for the compiler, CMake, Ninja, and Skia. Use another release only if the user asks for one, and tell them it is untested.
- **The extension and CRTDisplayKit.** [`Extension/releases.txt`](Extension/releases.txt) lists each release of the extension with the commit of this repository it was built from and the CRTDisplayKit revision of its helper. Use the last line: the extension from this repository at that commit, and CRTDisplayKit at that revision, so that the live picture matches the helper's, which Export writes. CRTDisplayKit's C++ core is in `Cpp/`, and [its README](https://github.com/angelday/CRTDisplayKit/blob/main/Cpp/README.md) covers building it.
- **Platform.** This has been done on macOS. Nothing in the design is limited to macOS except the native view in stage 6, but Windows and Linux are untested. Tell the user so.
- **The user's own Aseprite.** Leave any installed copy alone and build beside it, as an app with its own name, icon, and, on macOS, bundle identifier, so the Dock, Finder, and Open With keep the two apart. Both use the same user folder, so run your tests with `ASEPRITE_USER_FOLDER` set to a temporary one.

Put the integration behind a build option, and prefer adding code to changing Aseprite's. Without the option Aseprite should build exactly as before, and a small, additive change is much easier to move to the next release.

## How It Fits Together

1. **Composite.** Draw the document's current frame, including edits in progress, without the layers the extension asks to leave out.
2. **Prepare.** Apply the extension's rules for what may go through the CRT and what is shown unprocessed.
3. **Render.** Hand the picture to CRTDisplayKit on a thread of its own.
4. **Show.** Draw the result in a dialog widget, with the extension's marks over it.

Two pieces of existing code are the reference for how a picture must look. Read them instead of guessing, and follow them where this guide is less precise:

- `runRender` in CRTDisplayKit's `Cpp/CLI/CLI.cpp` is what the helper does with an image.
- `Extension/src/crt-monitor.lua` is what the extension does before and after the helper. `makeActiveFrameImage`, `withPreviewArtwork`, and `performRenderImage` prepare a frame, `laced.split` and `laced.blend` handle laced pictures, and the functions in the `live` table are the caller of your API.

## The Lua API

This part is exact, since the released extension already calls it. Version 1 is a global table `CRTMonitor` and three methods on `Dialog`.

| API | What it does |
|---|---|
| `CRTMonitor.version` | `1`. The extension goes live only with this value, so set it once everything below without "optional" works. |
| `CRTMonitor.laced` | Optional. `true` when the view plays laced pictures. Without it they go through the helper. |
| `CRTMonitor.zoomLabel` | Optional. `true` when the view updates a zoom readout. |
| `CRTMonitor.render(image, settings [, palette])` | Returns the helper's render of an image, as an RGB `Image`. Ignores `laced`. |
| `CRTMonitor.indexed(image [, palette])` | Returns an indexed `Image` of canonical C64 colors 0 to 15, with 16 where the source is transparent. |
| `CRTMonitor.palette(settings)` | Returns VICE's 16 display colors as a 256 x 20 `Image` of swatches, the helper's `--palette`. |
| `CRTMonitor.source(sprite, frame, settings)` | Returns the prepared picture for a frame, counted from 1, as an RGB `Image` without a color space; then `raw`, `true` when it is shown without CRT processing; then the reason, worded as the extension words it; then, optionally, a detail image, described in stage 3. |
| `dialog:crtmonitor { ... }` | Adds the live view, or reconfigures the one with the same `id` in place, keeping its zoom and position. |
| `dialog:column { id, visible }`, `dialog:endcolumn()` | Stack the widgets between them in a column beside the previous widget. `dialog:modify` shows and hides the column by its `id`. |

An image argument is what the extension would save for the helper: an indexed image takes its colors from `palette`, and an index with no color is opaque black. Errors are raised as Lua errors.

`settings` holds what the helper would be given:

| Field | Meaning |
|---|---|
| `emulation` | `"VICE"` or `"MAME"` |
| `scale` | `2` or `3` |
| `trueAspect` | The C64's pixel shape instead of square pixels, for VICE |
| `doubleWidth` | Repeat every pixel once across, for 2:1 pixels |
| `managedPalette` | The document uses the extension's own C64 palette |
| `exclude` | Ids of layers to leave out |
| `vice` | `{ model, brightness, contrast, saturation }`, the numbers on VICE's resource scales, such as 1000 |
| `mame` | `{ pixelAspect, curvature, brightness, contrast, saturation }`, the aspect a CRTDisplayKit preset name |
| `laced`, `lacedFlicker` | Split the picture into two phases, and alternate them or show their blend |

`dialog:crtmonitor` takes those same fields beside its own:

| Field | Meaning |
|---|---|
| `id`, `sprite`, `frame` | The widget's id and what it shows. `frame` counts only while no editor drives the view. |
| `width`, `height` | The size of the extension's own render, which is the view's 100% |
| `live`, `refresh` | With `live = false` the picture holds until a call with `refresh = true`. |
| `center`, `oncenter` | Turn Center on or off. `oncenter` gets `{ center = false }` when a drag turns it off. |
| `resetZoom` | `true` returns to 100%. |
| `zoomLabel` | The id of a dialog label to update with the zoom, such as `125%` |
| `onpaint` | Draws the extension's marks over the picture. Its event has `context`, a `GraphicsContext` over the visible part of the picture, and `viewport = { x, y, width, height, sourceX = 0, sourceY = 0, scaleX, scaleY }`, which maps pixels of the extension's render into that context. `Dialog:repaint()` must call it again. |

## Stages

Each stage leaves something that works and can be checked. Finish one, including its check, before starting the next. After stage 5 the user has the main thing, a monitor that follows the brush; stages 6 and 7 complete it.

### 1. Build Aseprite with the Extension Inside

Build and start the plain source first, so a toolchain problem can't be mistaken for one of yours. Then put the extension in the app and give the app its pink icon.

- Aseprite loads every extension in its own `data/extensions` folder, as it loads its theme and palettes, and doesn't let the user uninstall them. Put the extension there as a release lays it out: the files `Aseprite/Scripts/package-release.sh` puts in the extension at the pinned commit, with their license notices, and the helper under `bin/`. A local build needs no signing and no `SOURCE.txt`.
- Build the helper from the pinned CRTDisplayKit as a release does: CRTDisplayKit's Swift `crtdisplaykit` product, with its resource bundle, on macOS, and its C++ CLI elsewhere. The comparisons in later stages use it too.
- Make placing the extension part of the build, so that every build of the app carries it.
- Aseprite also loads the user folder's extensions, without checking names. If the user has the extension installed in their regular Aseprite, the app would run both copies. Have the app load only its own copy of an extension it carries, behind the build option like the rest of the integration.
- The app's icon is Aseprite's own, recolored pink as part of the build. Start from the large icon in Aseprite's source, `data/icons/hd/asehd.png`, and map each opaque pixel by its luminance, from 0 to 1 with Rec. 709 weights on the sRGB values, onto a ramp: `#2E0F22` at 0, `#7A335C` at 0.38, `#E85C98` at 0.57, and `#FFD6E7` at 1. The outline and eyes turn plum, the blue-gray base hot pink, and the white face light pink. Leave partly transparent pixels, the shadow and the smooth edges, as they are.
- Pack the pink icon in the sizes the platform asks for, and use it wherever the app shows its own icon. On macOS the source has no `.icns` for the app, although its `Info.plist` names one, so a plain build has no icon. Windows takes the icon from the `.ico` in the app's resources, and Linux from the PNGs in `data/icons`.

**Check:** in a headless run with a temporary user folder, the extension loads from the app, and its helper renders a sample picture. Add a copy of the extension to that user folder, and only the app's copy loads. Look at the icon at its largest and smallest sizes: it is pink, with clean edges and its shadow still gray.

### 2. Render in Process

Link CRTDisplayKit's core library, without its viewer, and add `render`, `indexed`, and `palette`.

- CRTDisplayKit needs C++20, and Aseprite may build as an older standard. Keep CRTDisplayKit's headers inside one small library with a plain interface instead of raising Aseprite's standard.
- The helper reads a PNG, and its decoder premultiplies alpha. Do the same to the pixels you pass in, with the same rounding.
- Ask the core for the output the helper asks for: `trueAspect`, the pixel aspect, and pictures that aren't C64 art each take their own path in `runRender`.

**Check:** run Aseprite with `-b --script`, render a few images through `CRTMonitor.render` and through the helper, and compare. Indices and palettes must be equal. Renders may differ by rounding, because the helper and Aseprite are compiled differently: accept a difference of 1 per channel, or more than 1 in at most 0.1% of channels with a mean difference of at most 0.03. A larger difference is a mistake, not rounding.

### 3. Composite a Frame

Add `CRTMonitor.source`, using Aseprite's own document renderer.

- Leave out the `exclude` layers as if they were hidden, without changing the document or its undo history.
- The extension places reference layers at whole pixels, resized with nearest neighbor. Aseprite draws them at fractional positions, which gives other pixels, so draw visible ones the extension's way.
- With `managedPalette`, map the frame by palette index, not by color. Calibration changes the palette's colors, and they no longer identify the C64 color. When a visible reference layer changes the picture, the indices don't describe it, and it goes by color.
- For VICE, transparent pixels become black, and partial transparency or more than 16 colors make a frame `raw`. MAME takes any picture as it is.
- A raw frame whose reference layer has more pixels than the canvas gives it room for looks better drawn at a higher zoom. That is the optional detail image; keep its size bounded.

**Check:** the picture must equal the image the extension writes for the helper, pixel for pixel. Try indexed and RGB documents, groups, opacity and blend modes, hidden and reference layers, 2:1 pixels, and frames that should be raw.

### 4. Put the View in the Dialog

Add `dialog:crtmonitor`, `dialog:column`, and `dialog:endcolumn`, then set `version = 1`. The extension now opens the live view.

- Watch the document for anything that changes the picture: pixels, layers, cels, palette, canvas size, color mode, and undo. Follow the editor's frame.
- Composite on the UI thread and render on another. Keep only the newest waiting picture, and drop results that arrive after a newer one.
- Never wait for a document that a filter or a script has locked. Try again shortly.
- The document, the editor, or the dialog can close while a render is running.
- Render the first picture before the dialog opens, so it doesn't open empty.

**Check:** finished edits, undo, frame changes, and CRT options show up without the helper running. The clash marks line up with the artwork.

### 5. Follow the Stroke

During a stroke, the layer's current pixels are in the canvas the tool draws into, not in the document. The editor shows them by swapping that canvas in for the layer, and the view has to do the same.

- That canvas is only complete where the tool has drawn, because the editor repaints only those areas. The view draws the whole frame, so fill in the rest from the cel. A stroke that creates a new cel has nothing to fill in from.
- The brush preview, moved pixels, and text being typed come from a separate temporary cel that the editor draws over the frame.
- MAME's renderer can be too slow to follow a stroke at a Retina display's resolution. Render a 1x draft at once, and the full picture when the drawing pauses.

**Check:** draw one long stroke on a layer that already has artwork, and keep the button down. The stroke appears as you draw, and the rest of the layer stays in place. Repeat on an empty layer, with a selection being moved, and with the text tool.

### 6. Zoom, Center, and a Sharp Picture

- **Zoom.** 100% is the whole render, and there is no smaller step. Go in quarter steps to 200%, then in larger ones up to 3200%. Keep the point under the pointer in place, and let a pinch build up to the next step. Set `zoomLabel = true` once the readout follows.
- **Wheel and Center.** Follow Aseprite's wheel preferences as its editor does, and its Preview window for Center. Any mouse button drags the picture, and a drag turns Center off.
- **Resolution.** Aseprite draws its interface at its own UI scale, which blurs scanlines and the CRT mask. Render at the display's device pixels and show the picture at that resolution.
- **On macOS** that took a native view over Aseprite's window. It must ignore the mouse, be clipped where other Aseprite windows and the cursor cover it, and move together with the dialog, which means updating it after Aseprite paints its widgets and before it shows them. Render again when the window moves to a display with another scale.
- **Elsewhere,** drawing the picture into Aseprite's own window is a sound start.

**Check:** the scanlines are even at 100%, the picture stays put while the dialog moves, and menus and other windows cover it properly.

### 7. Laced Pictures

A laced picture is two bitmaps a C64 alternates every frame. The document holds the picture they add up to, and the view makes the two phases from it.

- Split it exactly as `laced.split` does, and render both phases from the same composite, or a stroke tears between them.
- With `lacedFlicker`, alternate the phases every 20 ms, a PAL frame, timed by the display if you can: a UI timer is uneven. Tell the user before showing it to them that the picture flickers.
- Without it, show the phases averaged in linear light, exactly as `laced.blend` does. Switching between the two needs no new render.

Set `laced = true` when it works.

**Check:** each phase matches the helper's render of that phase, and the blend matches the one the extension exports.

## When It's Done

- The comparisons from stages 2, 3, and 7 pass, in a script the user can run again after an update.
- Aseprite still builds and works without the option, and other extensions are unaffected.
- In the app, the monitor's title reads **CRT Monitor Native**, and **Export → Save as rendered PNG** matches the live picture.
- The user has tried what a script can't: drawing, zooming, moving windows over the monitor, and flicker. Say which of these you couldn't check yourself.

Then tell the user where the built app is, which checks passed, that it is the one with the pink icon, that it has the extension inside and shares its settings with their regular Aseprite, that it is for their own use only, and how to build it again. To update the extension, build again from the new last line of `releases.txt`. For a newer Aseprite, start from its fresh source, move the changes over, and repeat the checks.
