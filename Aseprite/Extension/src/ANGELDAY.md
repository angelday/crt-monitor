# CRT Monitor angelday Features

The angelday edition is permanently macOS-only. Windows and Linux always use the standard package, including for private tests. The packaging script rejects combining `--angelday` with either non-Mac helper. If someone installs the personal package on another platform, the extension stops before registering commands and points them to `CRTMonitor.aseprite-extension`.

The author uses this edition privately and does not distribute it to other people. No separate source download needs to be published for this private build. Public standard releases continue to ship with their matching source archives. This guide and the flag that keeps the features off are public with the rest of the repository; the private part is the build.

Personal tools for retouching converted artwork. They exist only in angelday builds of the extension and are left out of release packages, `README.md`, the customer guide `README.txt`, and the release changelog. Everything else about the extension is documented in [README.md](README.md).

## Build

```sh
Aseprite/Scripts/package-release.sh --angelday
```

The script writes:

```text
Aseprite/Extension/Distribution/dist/CRTMonitor-macOS-angelday.aseprite-extension
```

The packaging script writes only the installable extension for this private build. It creates no separate source ZIP and includes no `SOURCE.txt` download notice. The installable extension does not embed the helper's source tree. License notices stay in the package.

Install it like the release package, by dropping it on the Aseprite canvas (not the Layers panel, which imports dropped files as layers) or through **Edit → Preferences → Extensions → Add Extension**. It replaces an installed release build, and a release build replaces it, because both use the same extension name. An angelday build shows **CRT Monitor v2.1 angelday**, or **CRT Monitor Native v2.1 angelday** in a CRT Monitor Native build, in the monitor title and **Version 2.1 angelday** in About.

Without `--angelday` the script builds the release package. The source keeps `local angeldayFeatures = false` in `c64-crt-monitor.lua`; an angelday build switches that single line on in the packaged copy only, and the script refuses to package if the line is missing or duplicated. Key bindings for angelday commands carry a trailing `<!-- angelday -->` marker in `c64-crt-monitor.aseprite-keys`; release packaging removes those lines and fails if an angelday command is still bound. `Aseprite/Extension/Tests/angelday-build.lua` checks that the source keeps this shape: one release-default flag, angelday commands registered only inside the `if angeldayFeatures then` block, Untouched cells updates returning early without the flag, and markers on exactly the angelday bindings.

The **Document Info → Help and keyboard shortcuts** window includes **8** for SWITCH layers in both emulations and **7** for Untouched cells in VICE.

## SWITCH Layers

With the monitor open for the active document, press **8** to toggle every layer whose name contains `SWITCH` (case-sensitive), such as `SWITCH C64 multicolor` and `SWITCH work`, including layers and groups inside groups. The layers switch together: if any of them is visible, all are hidden; otherwise all are shown. The shortcut does not select a layer or change parent groups' visibility. If the monitor is closed, another document is active, or no matching layer exists, the command is disabled. Auto-refresh updates the monitor as usual; use **Refresh** when it is off. The binding targets `C64ToggleSwitchLayer`, shown as **Toggle SWITCH Layers** under **View** and in **Edit → Keyboard Shortcuts**.

## Untouched Cells

For retouching an automatic conversion by hand: when a document has a layer named **Converted original** (the source, any case) and at least one image layer whose name contains `SWITCH` (the destinations, matched as for **8**), every monitor refresh marks the cells where the destinations are still pixel-for-pixel identical to the source in a top-level **Untouched cells** layer.

The lowest SWITCH layer in the stack is the base and must match the source color for color. Any non-transparent pixel on a SWITCH layer above it touches the cell, whatever its color, so a same-colored dot on an otherwise empty working layer marks a reviewed cell as done without changing the artwork. A cell stays marked only while the base matches the source and no upper SWITCH layer has a pixel in it; erasing the dot brings the mark back. SWITCH layers are compared whether visible or hidden, so toggling them with **8** leaves the marks as they are. Changing a marked cell's base pixels or painting into it on an upper SWITCH layer removes its mark on the next refresh, and undoing the change restores it.

Cells are 1/40 of the document width by 1/25 of its height, so logical 4x8 cells at 160 pixels wide and 8x8 cells at 320; pixels are compared by resolved color, and documents of other sizes are not marked. The layer uses the same marker colors, 67% starting opacity, document-native reference cels, composite exclusion, and undo rules as **Color clashes**, and is independent of the **Clashes** checkbox. It starts visible and locked, is created only when both named layers exist, and is identified by a layer property rather than its name. Release builds never create or update it, but still exclude an existing one from the monitor and exports, so documents edited in an angelday build stay correct.

Document changes that leave the monitor input unchanged, such as a layer rename, skip the render but still update **Untouched cells** in place, without touching the active site or creating layers, so a rename that adds or removes a SWITCH or source layer is reflected without interrupting typing in **Layer Properties**.

With the monitor open for the active document, press **7** to show or hide the **Untouched cells** layer without changing the selected drawing layer or refreshing the monitor. While the layer is visible, the monitor and **2x Detail** tint the same cells with its purple at the layer's opacity, matching the editor, over the image and under the cell outline. The tint follows the layer however it is shown or hidden, including its eye in the Layers panel, and repaints without rendering again; an opacity change applies on the next refresh. It is drawn over the cached image, like the clash tint, so it stays out of **Export → Save as rendered PNG**. The command is disabled when the monitor is closed, another document is active, or no such layer exists. The binding targets `C64ToggleUntouchedCellsLayer`, shown as **Toggle Untouched Cells Layer** under **View** and in **Edit → Keyboard Shortcuts**.
