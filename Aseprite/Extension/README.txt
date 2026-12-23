                      .d$$$$$$$  $$$$$$$b.  $$$$$$$b.
                      $$$$       $$$$ $$$$       $$$$
                      |$$:       |$$:_$$P'       |$$:
                      |%*:       |%*:"%*;.       |%*:
                      |;.:____.  |;.: |;.:       |;.:
                      `.______:  |__: |__:       |__:

.d$$$$$$$$$$b.  .d$$$$$b.  $$$$$$$b.  $$$$  $$$$$$$b.  .d$$$$$b.  $$$$$$$b.
$$$$ $$$$ $$$$  $$$$ $$$$  $$$$ $$$$  $$$$       $$$$  $$$$ $$$$  $$$$ $$$$
|$$: |$$: |$$:  |$$: |$$:  |$$: |$$:  |$$:       |$$:  |$$: |$$:  |$$:_$$P'
|%*: |%*: |%*:  |%*: |%*:  |%*: |%*:  |%*:       |%*:  |%*: |%*:  |%*:"%*;.
|;.: |;.: |;.:  |; `-' .:  |;.: |;.:  |;.:       |;.:  |; `-' .:  |;.: |;.:
|__: |__: |__:  `._____.'  |__: |__:  |__:       |__:  `._____.'  |__: |__:

                      .--. .--. .--.    .--. .--. .--. .--. .--. o |   .--.
                      |  ' |  | |  '    .--| `--. |  | |  | |  ' | |-- |  |
                      |--  |  | |       |  | .  | |--' |--' |    | |   |--'
                      |    `--' |       `--' `--' `--' |    |    | `-' `--'

CRT Monitor for Aseprite
Version 2.0.2, released 2026-12-23

Pixel art CRT monitor view right within Aseprite
Supports Commodore 64 hires/multicolor and Arcade artworks

Rendering engines were adapted from VICE 3.10 (C64) and MAME 0.289 Geom-deluxe (Arcade)


Requirements
============

- macOS 15 or later, Windows x64, or Linux x86-64
- Aseprite

Installation (macOS/Windows/Linux)
==================================

1. In Aseprite, choose "Edit → Preferences → Extensions"
2. Click "Add Extension"
3. Select CRTMonitor.aseprite-extension
4. Open an artwork document, then press "Ctrl+Shift+M" or choose "View → CRT Monitor..."

On first use, Aseprite asks for permission to run the bundled renderer and create temporary render files. Allow write access. The files are removed immediately after each preview or palette conversion.

By default in Aseprite, Screen Scaling is set to 200% and UI Element Scaling to 100%. When you open the monitor, CRT Monitor offers to swap them. Click "Why?" to learn how this keeps menus and panels the same size while showing the CRT monitor at its true size. Click "Set", then "Restart" to apply the change across Aseprite. After restarting, reopen your artwork and press "Ctrl+Shift+M" again.

Updating CRT Monitor
====================

Drop the new .aseprite-extension file onto the Aseprite canvas to install it. Avoid the Layers panel: files dropped there are imported as layers, and Aseprite reports that it can't load the extension. If Aseprite does not replace the installed version, remove CRT Monitor from the Extensions list first, then install the new extension again from the UI or by dropping the file onto the canvas.

Usage
=====

Choose "File → New C64 Document..." to start new artwork, then select Multicolor, Hires, or Laced multicolor and click Create. Multicolor creates a 160×200 Indexed document with 2:1 pixels and a visible 4×8 grid; Hires creates 320×200 with 1:1 pixels and an 8×8 grid. Laced multicolor creates the same canvas as Hires for a laced picture (see Laced pictures below). All three use VICE's default colors, a separate transparent palette entry that keeps black opaque, and one empty transparent layer/frame. The document already contains matching CRT Monitor settings in Your own palette mode, so opening the monitor skips setup and preserves its palette during calibration. Save as .aseprite to retain the settings. The command is available with no document open.

Press "Ctrl+Shift+M" to open CRT Monitor for the active document. On macOS, use "Control" for this shortcut.

For a document without saved settings, choose which emulation to use: VICE (Commodore 64) for C64 art, or MAME (Arcade) for any other pixel art (see MAME (Arcade) below). It looks at what the current frame shows first and marks one as suggested: up to 16 colors suggest VICE, and more colors or partially transparent pixels suggest MAME, since VICE would show them without CRT effects. Reference layers, and anything covered by artwork above it, are left out. The document keeps the choice; "Forget saved settings", in CRT options or "Document Info", lets you choose again. Documents made with "File → New C64 Document..." and documents set up with an earlier version use VICE.

With VICE, choose "Bitmap mode → Multicolor" or "Hires", then choose how to handle the palette:

- Remap palette to VICE destructively remaps your artwork to VICE's default colors. The 16-color limit applies across all layers and frames, including hidden layers and references. For layered artwork, try flattening a copy first so the original stays editable. Later calibration changes update the document's C64 palette.
- Your own palette preserves your pixels and palette for a non-destructive preview. Previews with more than 16 colors are shown without CRT effects. Calibration affects only the CRT Monitor preview.

In both modes, CRT Monitor saves its settings with the .aseprite document and restores them the next time you open the monitor. The Document Info window identifies the current mode as VICE palette or Your own palette. Documents set up with an earlier version keep their palette mode, bitmap mode, and monitor settings, and start from VICE's default picture settings. The monitor title shows CRT Monitor v2.0.2.

In Multicolor, the monitor shows each pixel double-wide when your document is 160 pixels wide or uses "Sprite → Properties... → Pixel Aspect Ratio → Double-wide Pixels (2:1)". Change the pixel aspect ratio there to change how the monitor shows your artwork; Hires always shows pixels at their own width.

With VICE, the monitor applies CRT processing whenever the visible image fits the C64 color and transparency limits, including C64 images stored as reference layers. Images with too many colors or partial transparency retain their original colors with no CRT effects. Document Info then shows CRT processing: Off with the cause, such as 17 colors (max 16) or partial transparency at a given pixel, and the PRG export check reports the same cause. A reference image with more pixels than its place on the canvas, such as a high-resolution scan stretched over your artwork, appears whole and in full detail at the monitor's size instead of reduced to your document's pixels. No extra status row appears, so the controls keep their positions. CRT returns automatically when valid C64 artwork is visible again. Auto-refresh controls these updates as usual; use Refresh when it is off.

Monitor controls
================

Pinch or scroll the mouse wheel over the monitor to zoom the preview through 100%, 125%, 150%, 175%, 200%, and higher steps. Drag the picture to pan. Default zoom shows the whole picture at 100%, and the percentage beside it shows the current zoom. The monitor renders at 2x, and zooming never changes the exported PNG.

Above the dividing line are the controls that change the picture: the checkboxes, Default zoom, and Refresh, which is available while Auto-refresh is off. Turning Auto-refresh back on also updates the picture. Below it, CRT options shows or hides its controls beside the picture, and Document Info and Export open their own windows.

Use CRT options to switch off True Aspect for square pixels or adjust VICE's picture settings. Unprocessed previews keep the same size and aspect settings; calibration and CRT effects apply again when CRT rendering returns. "Export → Save as rendered PNG" saves the whole picture at 2x whatever the zoom, without the brush preview or clash marks. With Auto-refresh off, refresh first to include recent edits.

"Export → Save as executable PRG" captures the current visible frame again and displays it on a C64 in the selected Hires or Multicolor mode, without CRT effects or display scaling. Pick one of the 16 C64 border colors in the Export dialog. Hires requires 320×200 pixels and two colors per 8×8 cell; Multicolor requires 160×200 logical or 320×200 paired pixels with valid cell colors and a shared background. The dialog explains why export is blocked and checks even with Clashes off. Fully transparent pixels become black in the export; partial transparency and more than 16 colors prevent export. Load and RUN the PRG; reset to leave the picture.

On macOS, "Save PRG and launch VICE" also opens the saved file in a separately installed copy of VICE. If CRT Monitor cannot find x64sc or x64, it asks you to locate the program and remembers your choice. The PRG stays saved even if VICE cannot start. On Windows and Linux, use "Save as executable PRG" and open the file in VICE manually.

CRT options opens inside the monitor window, to the right of the picture, and the window grows to make room. Click CRT options again to hide them. The monitor remembers whether they were showing the next time you open it. The picture updates when you pause while moving a slider. An older Aseprite, which cannot show them there, opens CRT options in a window of its own.

With VICE, CRT options contains True Aspect and the VIC-II model: the 6569R1, the first PAL revision, with fewer luma levels, or the 8565, which VICE starts with. Below them are VICE's Color, Contrast, and Brightness, in the units VICE's settings dialog shows, starting at VICE's defaults. VICE's other settings stay at their defaults. "Reset calibration" returns Color, Contrast, and Brightness to VICE's defaults.

Open "Document Info → Help and keyboard shortcuts" for a quick guide to the controls and default keys for your emulation. You can keep it open while you work. Closing Document Info also closes Help. About, beside it, shows the version and credits.

In Document Info, above "Forget saved settings", a compact summary shows whether the document has monitor settings, its palette mode or MAME, and what is stored: with VICE, calibration, VIC-II model, True Aspect, auto-refresh, clash mode/checking, and cell outline, or for a laced picture, True Aspect, auto-refresh, and Flicker; with MAME, pixel aspect, curvature, calibration, and auto-refresh. Save the document to keep those settings. "Forget saved settings" removes the profile and closes the monitor; the next opening starts at setup again, including the emulation choice.

In Multicolor, Detected BG is the only status row below the image. Hires hides that row. Document Info opens a separate floating window with the current frame, palette mode, input/output dimensions, render scale, pixel geometry, whether the picture is laced, bitmap checks, and whether CRT processing is on. It updates with each render, keeps its position across refreshes and reopening, and closes with the monitor. Cell outline, beside Auto-refresh and Clashes in both modes, draws a thin white outline around the 4x8 or 8x8 cell you are pointing at, or pointed at last. It is off by default and saved with your monitor settings.

The monitor mirrors your editing position with a filled brush preview and no outline. Built-in brushes follow their size, shape, rotation, and foreground color; custom image brushes show their own colors and transparent gaps. Other tools show one foreground-color pixel. The preview follows 2:1 pixels and True Aspect, keeps updating when Auto-refresh is off, and is excluded from exported images.

Color clashes in VICE
=====================

Clash checking works the same way on macOS, Windows, and Linux. It starts off. Each document remembers your choice.

1. Choose VICE and the bitmap mode that matches your artwork.
2. Turn on Clashes to highlight invalid cells in the editor and the monitor. CRT Monitor creates a locked Color clashes layer or shows it if it already exists.
3. Turn off Clashes to hide the layer and clear the highlights. You can also press "6" to toggle checking and layer visibility together. Your drawing layer stays selected.

To hide the highlights only in the editor, click the eye beside Color clashes. The layer stays hidden through refreshes until you show it again or switch Clashes off and back on.

In a document with 2:1 pixels, the transparency checkerboard behind your artwork may turn from stretched to square checks while Color clashes is visible. That is how Aseprite draws any visible reference layer when you are zoomed in; your document and its grid don't change. To keep the checkerboard the same either way, turn off "Edit → Preferences → Experimental → New render engine for sprite editor".

The shortcut works while the monitor is open for the active document and the Color clashes layer exists. It refreshes immediately, even with Auto-refresh off. To change the binding, go to "Edit → Keyboard Shortcuts" and search for "Toggle Color Clashes Layer". The default binding replaces Aseprite's "Zoom 3200%" shortcut.

Bitmap rules

- Hires requires a 320×200 canvas and allows two colors per 8×8 cell. It uses single-width pixels and has no shared background.
- Multicolor uses 4×8 cells at 160×200 or 8×8 cells at 320×200. At 160×200, the monitor shows the pixels double-wide. At 320×200, horizontal pixel pairs must match. A cell can use up to four colors. Every four-color cell must include the shared background.

Detected BG shows the shared background color, its C64 number and name, and a swatch. It comes from the clash check, so until you turn on Clashes it reads "Turn on Clashes to detect". Turning Clashes off again leaves the last detected background visible. If the canvas size does not match the bitmap mode, Document Info shows the required dimensions. To change modes, choose "Forget saved settings" and run setup again.

With Auto-refresh on, the marks follow edits, undo, redo, frame changes, and layer visibility. Otherwise, click Refresh. A preview with too many colors or partial transparency clears the marks and Detected BG.

The Color clashes layer stores marks for each checked frame. The monitor uses purple. In the editor, RGB documents use the same purple, Indexed documents use a color from your palette, and grayscale documents use white. The marks leave your palette unchanged. Adjust the layer's opacity to change the tint in the editor and the monitor. It starts at 67%. The marks stay out of PNG and PRG exports, even if you rename or group the layer.

When you open an older document, CRT Monitor updates the layer on refresh and keeps its saved marks on other frames, visibility, and custom opacity. Closing the monitor leaves the marks in the document. To clear the current frame's marks, turn off Clashes before closing the monitor.

Laced pictures
==============

A laced multicolor picture is two bitmaps the C64 alternates every frame, the second shifted one pixel to the right. You paint the picture the pair adds up to, and CRT Monitor shows the two phases the way a C64 would.

1. To start from scratch, choose "File → New C64 Document...", select Laced multicolor, and click Create. To start from an existing pair, choose "File → Import → Import Laced Pair...", pick the two phases as PNG files in either order, and click Import: a new document opens with the combined picture on an Intent layer, in VICE's palette. Neither needs a document open.
2. Paint it like any other artwork, on as many layers as you like.
3. Press "Ctrl+Shift+M". The monitor splits what you see into the two phases, renders both, and flickers between them every 50th of a second, like a PAL C64. Document Info shows "Laced picture: Yes".

Turn off Flicker, beside Auto-refresh, to see the two phases blended into the steady picture your eye takes from them. "Export → Save as rendered PNG" always saves that blend. The flicker pauses while the monitor renders, and since your screen probably refreshes 60 or 120 times a second rather than 50, it may look slightly uneven. Clashes, Cell outline, and Detected BG don't apply to laced pictures and are hidden. The document remembers that it is laced, and your Flicker choice, when you save it as .aseprite; "Forget saved settings" turns it back into ordinary artwork.

To take the picture to a C64 converter, use "Export → Save phases" instead of a PRG. It captures the current frame again and saves its two phases as plain PNGs, without CRT effects: the one you name, ending in -lace1, is the unshifted phase, and its -lace2 partner goes beside it. "Import Laced Pair" reads them back. CRT Monitor doesn't check whether each phase fits the C64's multicolor limits, so a picture can look right in the monitor and still fail to convert.

MAME (Arcade)
=============

With MAME (Arcade), the monitor draws your artwork in its own colors through MAME 0.289's CRT-Geom Deluxe preset, whatever its colors and however few, over black where it is transparent. It keeps zooming, Auto-refresh, the brush preview, Document Info, and "Export → Save as rendered PNG", and leaves out everything that is about C64 bitmaps: Detected BG, Clashes, double-wide Multicolor pixels, Cell outline, the Color clashes layer and its "6" shortcut, and PRG export. The picture starts flat. Turn on "CRT options → Curvature" for a curved screen. Pixel aspect starts at Square, with presets for systems such as Neo Geo and SNES. For C64 pixel aspect, choose VICE. Color, Contrast, and Brightness start at 100%, which preserves the original colors. "Reset calibration" returns those three to 100%. These settings save with the document.

Sample images
=============

CRT Monitor comes with pictures to try it on, in the samples folder next to this README. Once the extension is installed, its own folder has them too: choose "Edit → Preferences → Extensions", select CRT Monitor, and click "Open Folder".

- flimbos-quest-c64.png: the loading screen of Flimbo's Quest (System 3, 1990), a 320×200 Multicolor picture. Open it, press "Ctrl+Shift+M", and choose VICE (Commodore 64) with "Bitmap mode → Multicolor".
- olatunji-lace1.png and olatunji-lace2.png: "Olatunji" by Electric (2001), a laced pair. Choose "File → Import → Import Laced Pair..." and pick both (see Laced pictures above).
- metal-slug-arcade.png: Metal Slug (SNK, 1996), 304×224. Choose MAME (Arcade), then set "CRT options → Pixel aspect" to Neo Geo.
- shadow-of-the-beast-amiga.png: Shadow of the Beast on the Amiga (Psygnosis, 1989), 320×200. Choose MAME (Arcade), then set "CRT options → Pixel aspect" to Amiga PAL.

Changelog
=========

2.0.2 (2026-12-23)

- Opening the monitor on a document with saved settings now also offers to swap Aseprite's default scaling, so the monitor no longer shows twice as large.
- CRT options now opens inside the monitor window, beside the picture, instead of in a window of its own. The CRT options button shows and hides it, and the monitor remembers your choice. "Forget saved settings" is in Document Info.
- The monitor keeps its window, zoom, and position while you draw or adjust CRT options.
- The monitor has fewer buttons: the controls that change the picture sit right below it, with CRT options, Document Info, and Export in one row under them. About is now in Document Info.
- The 2x, 3x, and 2x detail buttons are gone; zoom the monitor to look closer. The monitor and exported PNGs are always 2x, and a document saved at 3x opens at 2x.
- Refresh is available only while Auto-refresh is off, and turning Auto-refresh back on updates the picture right away.

2.0.1 (2026-12-22)

- Pinch or use the mouse wheel over the preview to zoom, then drag to pan. Default zoom takes you back to 100%, and PNGs still export at the 2x or 3x output size you selected.
- 2:1 pixels now come from your document. In Multicolor, the monitor shows pixels double-wide when the canvas is 160 pixels wide or "Sprite → Properties... → Pixel Aspect Ratio" is set to Double-wide Pixels (2:1). The 2:1 pixels checkbox is gone from First-Time Document Setup and the monitor, and a choice saved with an earlier version no longer applies.

2.0 (2026-12-16)

C64 CRT Monitor is now CRT Monitor and works on macOS, Windows, and Linux. Pixel away!

- Open it with "View → CRT Monitor..." or "Ctrl+Shift+M". Your shortcuts and saved document settings carry over.
- CRTMonitor.aseprite-extension now includes renderers for macOS, Windows x64, and Linux x86-64.
- VICE's CRT: The monitor now shows your artwork the way the VICE emulator does, with the VIC-II model (6569R1 or 8565), Color, Contrast, and Brightness in CRT options.
- MAME for arcade art: First-Time Document Setup asks whether a document uses VICE (Commodore 64) or MAME (Arcade), and suggests one from the colors in your artwork. MAME shows pixel art in its own colors through MAME's CRT-Geom Deluxe and hides the C64-only controls. The screen starts flat, with Curvature, Pixel aspect, Color, Contrast, and Brightness available in CRT options.
- Multicolor and Hires: Work in either bitmap mode, or use "File → New C64 Document..." to start with the right canvas, pixel ratio, grid, and Indexed VICE palette. Easy does it!
- Laced pictures: Start one with "File → New C64 Document..." and Laced multicolor, or open the two phases of an existing one as a single picture to edit with "File → Import → Import Laced Pair...". The monitor splits it back into its phases and flickers between them like a C64, or shows them blended with Flicker off, and Export saves the two phases as PNGs.
- If Aseprite's default scaling makes the monitor twice as large, First-Time Document Setup now offers to swap the two scaling settings and restart Aseprite.
- Live clash checking starts off. Turn on Clashes to highlight invalid cells in the editor and both previews. Once the Color clashes layer exists, pressing "6" does the same as toggling Clashes.
- In Indexed documents, the Color clashes layer now highlights the correct cells without darkening the rest of the canvas.
- Preview while drawing: The monitor follows your brush, including custom brushes, and a floating 2x Detail view, docked below the monitor, lets you inspect the CRT result up close. Turn on Cell outline to draw a white outline around the cell you are pointing at in both views.
- Reference layer support: Visible references appear in the monitor; images outside the C64 color limits retain their original colors, and high-resolution references show whole, in full detail.
- Renaming layers: Typing a layer name while the monitor is open no longer loses focus or triggers shortcuts.
- Clearer setup and controls: Choose the bitmap mode and 2:1 pixels, then VICE remapping or your own palette, with monitor settings saved per document. A wider CRT options window handles display controls and can forget the document's settings to set it up again; Document Info shows document details and saved settings.
- "Document Info → Help and keyboard shortcuts" shows the monitor controls and default shortcuts for VICE or MAME.
- The Close button in Document Info dismisses the dialog and leaves the monitor open.
- If VICE remapping fails, a compact message explains the color and transparency limits and how to keep your original layers intact.
- Why there is no CRT: When the monitor shows your artwork without CRT effects, Document Info tells you why, such as 17 colors or partial transparency at a given pixel.
- Canvas size check: If your canvas doesn't fit the bitmap mode, such as a 160×200 document set to Hires, clash marks are turned off and Document Info shows the size the mode needs.
- PNG and C64 export: Save a rendered PNG or an executable Hires/Multicolor PRG with your choice of border color. On macOS, you can also launch VICE directly.
- Sample images: A C64 loading screen, a laced pair, and arcade and Amiga art to try the monitor on, in the samples folder.
- The monitor's temporary files no longer appear in "File → Open Recent".
- Aseprite's permission prompts on first use now fit on the screen, so Allow is always within reach.

1.0.1 (2026-08-25)
- Improvement: The status line now identifies the document's palette mode: Managed or Original.
- Fix: The monitor remains attached to the document that opened it. Opening another document never renders it in the monitor or changes it.

1.0
- First public release.

Source code
===========

CRT Monitor is developed in the open at https://github.com/angelday/crt-monitor. Matching source and build instructions for each release are available as a separate download alongside the extension on the release page. SOURCE.txt inside the installed extension identifies the exact source ZIP and its SHA-256. You do not need to download or install the source ZIP to use CRT Monitor. License notices are included in the extension's licenses folder.

Contact
=======

Support and updates: https://angelday.itch.io/crt-monitor-for-aseprite
