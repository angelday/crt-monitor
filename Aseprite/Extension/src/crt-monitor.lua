-- CRT Monitor
--
-- Render the active Aseprite frame through the local crtdisplaykit helper in
-- an Aseprite dialog canvas, and check and export it with c64-bitmap.lua.
-- crtdisplaykit-helper.lua runs the helper.

if app.apiVersion == nil or app.apiVersion < 25 then
  return app.alert("CRT Monitor requires Aseprite 1.3 RC5 or later.")
end

if not app.isUIAvailable then
  return
end

-- The monitor's dialogs, each nil while closed: preview, detail, info, help,
-- advancedOptions, about, export, and newDocument. detailBounds,
-- detailDockedPosition, and infoBounds keep where the detail and Info windows
-- reopen; previewInfo and detailPreview hold what the Info lines and the 2x
-- Detail canvas show. One table, since the main chunk is near Lua's limit of
-- 200 locals; see the README's Development Verification.
local dialogs = {}
-- crtdisplaykit renders, writes palettes, and maps colors to canonical indices;
-- crtdisplaykit-helper.lua runs it and reads its outputs, and c64-bitmap.lua
-- checks bitmap cells on those indices and writes PRGs. init loads both.
local Helper = nil
local C64Bitmap = nil
-- Aseprite's preferences for this extension; viceExecutable holds the VICE
-- program the user chose when it was not found.
local extensionPreferences = {}
local extensionVersion = "2.1"
-- Personal tools: the SWITCH layer toggle and Untouched cells. Release
-- packages keep this false; package-release.sh --angelday
-- sets it in the packaged copy only.
local angeldayFeatures = false
if angeldayFeatures and not (app.os and app.os.macos) then
  return app.alert("This build is macOS-only. Install CRTMonitor.aseprite-extension instead.")
end
local authorWebsite = "https://jozsefschaffer.com/"
local extensionPropertyKey = "jozsefschaffer/c64-picture-workshop"
-- 2 holds VICE's settings. Version 1 held Colodore's, which do not carry
-- over; such a profile keeps its other settings with VICE's defaults.
local profileSchemaVersion = 2
local renderImage
local makeActiveFrameImage
local showRenderedImage
local showAdvancedOptions
local showVICESetupDialog
local identifyPixels
local showAboutDialog
local showSaveRenderedPNG
local showExportDialog
local stopPreviewTracking
local startPreviewTracking
local schedulePreviewRefresh
local scheduleAdvancedSettingsRefresh
local refreshAdvancedPalette
local currentDisplayPalette
local remapSpriteToCurrentPalette
local updateManagedDocumentPalette
local previewDialogsBeingReplaced = {}
local displayedPreviewWidth = nil
local displayedPreviewHeight = nil
local displayedBitmapMode = nil
local previewSprite = nil
local previewSpriteChangeListener = nil
local previewSpriteLayerVisibilityListener = nil
local previewSiteChangeListener = nil
local previewFrameNumber = nil
local previewRefreshTimer = nil
local layerVisibilityWatchTimer = nil
local advancedSettingsRefreshTimer = nil
local previewCursorTimer = nil
local previewCursor = nil
local previewCursorBrush = nil
local previewLoupePoint = nil
local activeFrameRefresh = nil
local previewLayerVisibilitySignature = nil
local renderedContentSignature = nil
local pendingRefreshNeedsRender = false
local detailZoom = 2
local presentationScale = 2
local trueAspect = true
-- The document's emulation: "VICE" for C64 art, "MAME" for arcade art in its
-- own colors. Chosen once per document; see showEmulationDialog.
local emulation = "VICE"
-- VICE's display settings; see defaultVICESettings.
local viceSettings
-- MAME's display settings; see defaultMAMESettings.
local mameSettings
local autoRefresh = true
local clashCheck = false
local cellOutline = false
local bitmapMode = "Multicolor"
local updatingClashLayer = false
local clashLayerStructureAllowed = true
local detectedBackground = nil
-- angelday: the latest Untouched cells marks for the monitored document.
local untouchedCellsMarks = nil
-- Laced pictures: a laced document's composite is the
-- reconstructed intent, which the monitor splits into its two phases, renders
-- both, and alternates at the PAL frame rate or shows blended. Its state and
-- functions share one table: the main chunk is near Lua's limit of 200 locals.
local laced = {
  -- The monitored document is a laced intent.
  intent = false,
  -- Alternate the phases; otherwise show their blend.
  flicker = true,
  -- The latest laced render's phases, { phases = { first, second } }, and
  -- their blend once needed.
  preview = nil,
  phaseIndex = 1,
  timer = nil,
  importDialog = nil,
  mixTable = nil
}
-- The live monitor: an Aseprite built with CRTDisplayKit defines CRTMonitor,
-- and the monitor then shows a native view that follows every brush stroke
-- while this script keeps its controls and marks. current holds the latest
-- live render's document, frame, and options, or nil while the monitor shows
-- the helper's render. One table, for the same 200-local reason.
local live = {
  current = nil,
  -- The live monitor renders at 2x and zooms in from there, so it has no 3x
  -- render or 2x Detail window.
  scale = 2,
  -- Sprite ids whose monitor has Center off for this session. Like the
  -- Preview window's Center button, it starts on for each document, and a drag
  -- in the monitor turns it off.
  centerOff = {}
}
-- Cell tints both preview windows paint for visible annotation layers.
local previewLayerTints = nil
local advancedPaletteImage = nil
local managedPaletteSprite = nil
local removingDocumentProfile = false
local renderInProgress = false
local pendingRenderRequest = nil
local renderSequence = 0
local renderEpoch = 0
local activeRenderEpoch = nil

local function renderSuperseded()
  return pendingRenderRequest ~= nil
      or (previewRefreshTimer and previewRefreshTimer.isRunning)
      or (activeRenderEpoch ~= nil and activeRenderEpoch ~= renderEpoch)
end

-- DisplayKit's canonical palette: VICE 3.10's 8565 colors at its default
-- settings, without CRT effects. Import recognizes it exactly.
local canonicalC64Palette = {
  { 0x00, 0x00, 0x00 }, { 0xff, 0xff, 0xff },
  { 0xaf, 0x3c, 0x58 }, { 0x7e, 0xf3, 0xd6 },
  { 0xaa, 0x40, 0xf5 }, { 0x62, 0xd5, 0x32 },
  { 0x2c, 0x3d, 0xec }, { 0xff, 0xff, 0x46 },
  { 0xb7, 0x63, 0x1e }, { 0x77, 0x53, 0x00 },
  { 0xee, 0x7b, 0x95 }, { 0x62, 0x62, 0x62 },
  { 0x94, 0x94, 0x94 }, { 0xb7, 0xff, 0x86 },
  { 0x73, 0x85, 0xff }, { 0xcd, 0xcd, 0xcd }
}

local clashMarkerColor = { r = 176, g = 0, b = 255 }

-- Presentation labels in DisplayKit's fixed canonical index order.
local canonicalC64ColorNames = {
  "black", "white", "red", "cyan", "purple", "green", "blue", "yellow",
  "orange", "brown", "light red", "dark gray", "gray", "light green", "light blue", "light gray"
}

-- VICE's display settings in the units VICE's settings dialog shows, as
-- CRTDisplayKit's web component and C64 Graphics Explorer take them. Each
-- range maps to VICE's resource integer, round(offset + value * scale), which
-- the helper reads from a VICE configuration. The monitor offers VICE's
-- calibration and VIC-II model; VICE's other settings keep their defaults.
local viceRanges = {
  brightness = { min = 0, max = 200, scale = 10, offset = 0, key = "brightness" },
  contrast = { min = 0, max = 200, scale = 10, offset = 0, key = "contrast" },
  saturation = { min = 0, max = 200, scale = 10, offset = 0, key = "saturation" }
}
-- The VIC-II models available in CRT options, as C64 Graphics Explorer does: the first
-- PAL revision and the model VICE starts with. A stored 6569 restores as the
-- default.
local viceModels = { "6569R1", "8565" }
-- Saved under CRTDisplayKit's web component names.
local viceProfileKeys = {
  brightness = "viceBrightness", contrast = "viceContrast", saturation = "viceSaturation", model = "viciiModel"
}

-- VICE's own defaults, whose colors are the canonical palette.
local function defaultVICESettings()
  return { brightness = 100, contrast = 125, saturation = 125, model = "8565" }
end

-- Settings restored from a profile: each stored value in range, otherwise the
-- default. A version 1 profile's first-revision VIC-II becomes the 6569R1.
-- Settings the monitor no longer offers are ignored.
local function storedVICESettings(profile)
  local settings = defaultVICESettings()
  for name, range in pairs(viceRanges) do
    local value = tonumber(profile[viceProfileKeys[name]])
    if value and value >= range.min and value <= range.max then
      settings[name] = value
    end
  end
  local model = profile[viceProfileKeys.model]
  for _, candidate in ipairs(viceModels) do
    if model == candidate then settings.model = model end
  end
  if profile.schema == 1 and profile.vicIIFirstRevision == true then
    settings.model = "6569R1"
  end
  return settings
end

-- Writes settings as the VICE configuration `crtdisplaykit config` prints,
-- with VICE's defaults for the settings the monitor does not offer.
local function writeVICEConfiguration(path, settings)
  local fields = { '"version": 1', '"tint": 1000', '"gamma": 1000', '"blur": 500',
    '"scanline_shade": 750', '"odd_line_offset": 750', '"odd_line_phase": 1250', '"delay_line": "full"',
    '"vicii_model": "' .. settings.model:lower() .. '"' }
  for name, range in pairs(viceRanges) do
    fields[#fields + 1] = string.format('"%s": %d', range.key,
        math.floor(range.offset + settings[name] * range.scale + 0.5))
  end
  local file = io.open(path, "wb")
  if not file then return false end
  local written = file:write("{" .. table.concat(fields, ", ") .. "}\n")
  file:close()
  return written ~= nil
end

-- MAME draws arcade art through MAME 0.289's CRT-Geom Deluxe preset in the
-- picture's own colors. The CRT options dialog offers the helper's pixel aspect presets,
-- under the names --pixel-aspect takes, the tube's curvature, and MAME's
-- color sliders. The C64's aspect is left out: C64 art belongs to VICE.
local mamePixelAspects = {
  { name = "square", label = "Square" }, { name = "neo-geo", label = "Neo Geo" },
  { name = "snes", label = "SNES" }, { name = "mega-drive", label = "Mega Drive" },
  { name = "amiga-pal", label = "Amiga PAL" }, { name = "amiga-ntsc", label = "Amiga NTSC" },
  { name = "vga", label = "VGA" }
}
-- MAME's Screen Brightness, Screen Contrast, and Color Saturation, in MAME's
-- units and ranges, where 1 leaves the colors as they are, with the helper's
-- options for them. The CRT options dialog shows them as percentages, since Aseprite's
-- sliders take whole numbers.
local mameColors = {
  { name = "saturation", label = "Color", min = 0, max = 4, option = "--crt-geom-deluxe-saturation" },
  { name = "contrast", label = "Contrast", min = 0.1, max = 2, option = "--crt-geom-deluxe-contrast" },
  { name = "brightness", label = "Brightness", min = 0.1, max = 2, option = "--crt-geom-deluxe-brightness" }
}
local mameProfileKeys = {
  pixelAspect = "mamePixelAspect", curvature = "mameCurvature",
  brightness = "mameBrightness", contrast = "mameContrast", saturation = "mameSaturation"
}

local function defaultMAMESettings()
  return { pixelAspect = "square", curvature = false, brightness = 1, contrast = 1, saturation = 1 }
end

local function mamePixelAspectLabel(name)
  for _, aspect in ipairs(mamePixelAspects) do
    if aspect.name == name then return aspect.label end
  end
  return name
end

-- A stored preset the helper names, otherwise square, and each stored color
-- value in range, otherwise 1.
local function storedMAMESettings(profile)
  local settings = defaultMAMESettings()
  local aspect = profile[mameProfileKeys.pixelAspect]
  for _, candidate in ipairs(mamePixelAspects) do
    if aspect == candidate.name then settings.pixelAspect = aspect end
  end
  local curvature = profile[mameProfileKeys.curvature]
  if type(curvature) == "boolean" then settings.curvature = curvature end
  for _, color in ipairs(mameColors) do
    local value = tonumber(profile[mameProfileKeys[color.name]])
    if value and value >= color.min and value <= color.max then settings[color.name] = value end
  end
  return settings
end

viceSettings = defaultVICESettings()
mameSettings = defaultMAMESettings()

-- Export's suggested file, beside the document: the rendered PNG by default,
-- the PRG with kind true, or a laced picture's first phase with kind "lace".
local function defaultExportPath(sprite, kind)
  sprite = sprite or app.sprite
  local ending = kind == "lace" and "-lace1.png" or kind and "-c64.prg" or "-crt.png"
  if sprite and sprite.filename and sprite.filename ~= "" then
    return app.fs.joinPath(app.fs.filePath(sprite.filename),
                           app.fs.fileTitle(sprite.filename) .. ending)
  end

  return app.fs.joinPath(app.fs.userDocsPath, kind == "lace" and "crt-monitor-lace1.png"
      or kind and "crt-monitor.prg" or "crt-monitor.png")
end

local function documentName(sprite)
  if sprite and sprite.filename and sprite.filename ~= "" then
    return app.fs.fileName(sprite.filename)
  end
  return "Untitled"
end

-- A dialog is as wide as its title, so a long name is shortened in the
-- middle, keeping the end, where a version or the extension usually is.
local function shortDocumentName(sprite)
  local name = documentName(sprite)
  local length = utf8.len(name)
  if not length then
    -- Not UTF-8: shorten by bytes.
    return #name <= 28 and name or name:sub(1, 14) .. "..." .. name:sub(-11)
  end
  if length <= 28 then return name end
  -- Parenthesized: newer Lua's utf8.offset also returns where the character ends.
  return name:sub(1, (utf8.offset(name, 15)) - 1) .. "..." .. name:sub((utf8.offset(name, -11)))
end

local function previewSize(rendered)
  return rendered.width, rendered.height
end

local function canonicalDocumentPalette()
  local palette = Palette(17)
  for index, rgb in ipairs(canonicalC64Palette) do
    palette:setColor(index - 1, Color {
      r = rgb[1],
      g = rgb[2],
      b = rgb[3],
      a = 255
    })
  end
  palette:setColor(16, Color { r = 0, g = 0, b = 0, a = 0 })
  return palette
end

local function resetSessionSettings()
  emulation = "VICE"
  presentationScale = 2
  trueAspect = true
  viceSettings = defaultVICESettings()
  mameSettings = defaultMAMESettings()
  autoRefresh = true
  clashCheck = false
  cellOutline = false
  bitmapMode = "Multicolor"
  laced.intent = false
  laced.flicker = true
end

local function loadDocumentProfile(sprite)
  if not sprite then
    return nil
  end

  local properties = sprite.properties(extensionPropertyKey)
  if properties.schema ~= profileSchemaVersion and properties.schema ~= 1 then
    return nil
  end

  return properties
end

local function refreshDocumentProfileSummary()
  if not dialogs.info then return end
  local bounds = dialogs.info.bounds
  local profile = loadDocumentProfile(previewSprite)
  local status = "Document settings: None"
  if profile then
    local mame = profile.emulation == "MAME"
    status = "Document settings: Present (" .. (mame and "MAME"
        or profile.managedPalette == true and "VICE palette" or "Your own palette") .. ")"
    dialogs.info:modify { id = "profile_contents", text = mame
        and "Stores: MAME emulation, pixel aspect, curvature,"
        or "Stores: VICE emulation, palette mode, calibration, VIC-II model," }
    dialogs.info:modify { id = "profile_geometry", text = mame
        and "calibration, scale, auto-refresh."
        or profile.laced == true and "scale, auto-refresh, laced picture, flicker."
        or "scale/pixels, auto-refresh, clash mode and checking, cell outline." }
  end
  dialogs.info:modify { id = "profile_status", text = status }
  dialogs.info:modify { id = "profile_contents", visible = profile ~= nil }
  dialogs.info:modify { id = "profile_geometry", visible = profile ~= nil }
  dialogs.info:modify { id = "forget_settings", enabled = profile ~= nil }
  local sizeHint = dialogs.info.sizeHint
  dialogs.info.bounds = Rectangle(bounds.x, bounds.y, sizeHint.width, sizeHint.height)
  dialogs.info:repaint()
end

-- A document profile: the monitor's settings, then VICE's under their
-- profile names.
local function documentProfile(managesPalette, monitor, settings)
  local profile = {
    schema = profileSchemaVersion,
    managedPalette = managesPalette,
    usesTransparency = managesPalette
  }
  for key, value in pairs(monitor) do profile[key] = value end
  for name, key in pairs(viceProfileKeys) do profile[key] = settings[name] end
  return profile
end

local function sessionProfile(managesPalette)
  local monitor = {
    emulation = emulation,
    presentationScale = presentationScale,
    trueAspect = trueAspect,
    autoRefresh = autoRefresh,
    clashCheck = clashCheck,
    cellOutline = cellOutline,
    bitmapMode = bitmapMode
  }
  if laced.intent then
    monitor.laced = true
    monitor.lacedFlicker = laced.flicker
  end
  for name, key in pairs(mameProfileKeys) do monitor[key] = mameSettings[name] end
  return documentProfile(managesPalette, monitor, viceSettings)
end

local function saveDocumentProfile(sprite, managesPalette)
  if not sprite then
    return
  end
  if managesPalette == nil then
    managesPalette = managedPaletteSprite == sprite
  end

  app.transaction("Save CRT Monitor Settings", function()
    sprite.properties(extensionPropertyKey, sessionProfile(managesPalette))
  end)
  refreshDocumentProfileSummary()
end

local function removeDocumentProfile(sprite)
  if not sprite then
    return
  end

  app.transaction("Remove CRT Monitor Settings", function()
    sprite.properties(extensionPropertyKey, {})
  end)
  managedPaletteSprite = nil
  refreshDocumentProfileSummary()
end

-- Forget saved settings in Document Info and CRT options: the monitor closes,
-- and opening it again asks for the emulation as on first use.
local function forgetDocumentSettings()
  removingDocumentProfile = true
  removeDocumentProfile(previewSprite)
  if dialogs.info then dialogs.info:close() end
  if dialogs.advancedOptions then dialogs.advancedOptions:close() end
  if dialogs.preview then
    dialogs.preview:close()
  else
    stopPreviewTracking()
  end
end

local function restoreDocumentProfile(sprite, profile)
  resetSessionSettings()
  -- Profiles from before the emulation choice are VICE's.
  emulation = profile.emulation == "MAME" and "MAME" or "VICE"
  mameSettings = storedMAMESettings(profile)
  presentationScale = profile.presentationScale == 3 and 3 or 2
  trueAspect = profile.trueAspect ~= false
  viceSettings = storedVICESettings(profile)
  autoRefresh = profile.autoRefresh ~= false
  clashCheck = profile.clashCheck == true
  cellOutline = profile.cellOutline == true
  bitmapMode = profile.bitmapMode == "Hires" and "Hires" or "Multicolor"
  managedPaletteSprite = emulation == "VICE" and profile.managedPalette == true and sprite or nil
  laced.intent = emulation == "VICE" and profile.laced == true
  laced.flicker = profile.lacedFlicker ~= false
end

-- A laced picture is the hires-wide picture its two multicolor phases add up
-- to: Hires's canvas and grid, the grid showing the unshifted phase's cells,
-- with a laced Multicolor profile.
local function createC64Document(mode)
  local lacedPicture = mode == "Laced multicolor"
  assert(mode == "Multicolor" or mode == "Hires" or lacedPicture, "Invalid C64 bitmap mode")
  local multicolor = mode == "Multicolor"
  local previousSprite, previousLayer, previousFrame = app.sprite, app.layer, app.frame
  local sprite
  local ok, failure = pcall(function()
    sprite = Sprite(ImageSpec {
      width = multicolor and 160 or 320,
      height = 200,
      colorMode = ColorMode.INDEXED,
      transparentColor = 16
    })
    app.sprite = sprite
    app.transaction("Create C64 Document", function()
      sprite.pixelRatio = Size(multicolor and 2 or 1, 1)
      sprite.gridBounds = Rectangle(0, 0, multicolor and 4 or 8, 8)
      -- VICE's default colors, the canonical palette. Index 16 keeps
      -- transparency separate from the sixteen opaque C64 colors.
      sprite:setPalette(canonicalDocumentPalette())
      sprite.cels[1].image:clear()
      -- Independent defaults must not reset or copy another monitor session.
      local monitor = {
        emulation = "VICE",
        bitmapMode = lacedPicture and "Multicolor" or mode,
        presentationScale = 2,
        trueAspect = true,
        autoRefresh = true,
        clashCheck = false,
        cellOutline = false
      }
      if lacedPicture then
        monitor.laced = true
        monitor.lacedFlicker = true
      end
      sprite.properties(extensionPropertyKey, documentProfile(false, monitor, defaultVICESettings()))
    end)
    app.preferences.document(sprite).show.grid = true
    app.refresh()
  end)
  if not ok then
    if sprite then sprite:close() end
    if previousSprite then
      app.sprite, app.layer, app.frame = previousSprite, previousLayer, previousFrame
    end
    error(failure)
  end
  return sprite
end

local function showNewC64DocumentDialog()
  if dialogs.newDocument then return end
  local dialog
  dialog = Dialog {
    title = "New C64 Document",
    onclose = function()
      if dialogs.newDocument == dialog then dialogs.newDocument = nil end
    end
  }
  dialog:label { text = "Bitmap mode" }
  dialog:newrow()
  dialog:combobox {
    id = "bitmap_mode",
    options = { "Multicolor", "Hires", "Laced multicolor" },
    option = "Multicolor",
    onchange = function()
      dialog:modify { id = "geometry", text = dialog.data.bitmap_mode == "Multicolor"
          and "160x200, 2:1 pixels, 4x8 grid" or "320x200, 1:1 pixels, 8x8 grid" }
    end
  }
  dialog:newrow()
  dialog:label { id = "geometry", text = "160x200, 2:1 pixels, 4x8 grid" }
  dialog:newrow()
  dialog:label { text = "VICE default palette, Indexed color" }
  dialog:newrow()
  dialog:button {
    text = "Create",
    onclick = function()
      local mode = dialog.data.bitmap_mode
      dialog:close()
      local ok, failure = pcall(createC64Document, mode)
      if not ok then
        app.alert { title = "New C64 Document", text = "Could not create the document: " .. tostring(failure), buttons = "OK" }
      end
    end
  }
  dialog:button { text = "Cancel", onclick = function() dialog:close() end }
  dialogs.newDocument = dialog
  dialog:show { wait = false }
end

-- Aseprite saves preferences on normal quit. Wait for that process to exit
-- before opening the same installation. An empty ticket signals readiness.
-- Only a completed Exit command with no outstanding edits arms the restart.
local function prepareRestart(ticket)
  local executable = app.fs.appPath
  if not executable or not app.fs.isFile(executable) or app.fs.isFile(ticket) then return false end
  if Helper.windows then
    -- The runner starts PowerShell without a console. Identify one running
    -- copy by its full path. Never guess between multiple instances.
    local function literal(path)
      -- PowerShell also treats U+2018 through U+201B as quote marks.
      assert(not path:find("\226\128[\152-\155]"))
      return "'" .. path:gsub("'", "''") .. "'"
    end
    local script = "$exe=" .. literal(executable) .. "; $ticket=" .. literal(ticket) .. "; " .. [[
$ErrorActionPreference='Stop';
$apps=@(Get-Process -Name ([IO.Path]::GetFileNameWithoutExtension($exe)) | Where-Object { $_.Path -eq $exe });
if ($apps.Count -ne 1) { exit 1 };
[IO.File]::Open($ticket,'CreateNew').Close();
try {
  for ($i=0; $i -lt 3000; $i++) {
    if (![IO.File]::Exists($ticket)) { break };
    if ($apps[0].WaitForExit(100)) {
      if ([IO.File]::ReadAllText($ticket) -eq 'restart') { Start-Process -FilePath $exe };
      break
    }
  }
} finally { [IO.File]::Delete($ticket) }
]]
    local powershell = app.fs.joinPath(os.getenv("SystemRoot"), "System32", "WindowsPowerShell", "v1.0", "powershell.exe")
    if not Helper.run({ { start = powershell, "-NoProfile", "-NonInteractive", "-Command",
        (script:gsub("\n", " ")) } }) then return false end
    local deadline = os.clock() + Helper.jobStartTimeout
    while os.clock() < deadline do
      if app.fs.isFile(ticket) then return true end
    end
    return false
  end

  -- Aseprite starts the shell that runs Helper.shell's command, so that
  -- shell's $PPID, passed as $1 before detaching, is Aseprite. Use Launch
  -- Services for a macOS bundle and the executable itself for a standalone
  -- install.
  local bundle = executable:match("^(.*%.app)/Contents/MacOS/[^/]+$")
  local launch = bundle and "/usr/bin/open " .. Helper.shellQuote(bundle) or Helper.shellQuote(executable)
  local script = "ticket=" .. Helper.shellQuote(ticket) .. "; parent=$1; test -x " .. Helper.shellQuote(executable) .. [[ || exit 1
(set -C; : > "$ticket") || exit 1
(
  i=0
  while kill -0 "$parent" 2>/dev/null && [ "$i" -lt 3000 ]; do
    [ -f "$ticket" ] || exit
    sleep 0.1
    i=$((i+1))
  done
  if ! kill -0 "$parent" 2>/dev/null && [ "$(cat "$ticket")" = restart ]; then
    ]] .. launch .. [[;
  fi
  rm -f "$ticket"
) </dev/null >/dev/null 2>&1 &
]]
  return Helper.shell(script, '"$PPID"')
end

local function restartAseprite()
  local ticket = app.fs.joinPath(app.fs.tempPath, Helper.uniqueName() .. ".restart")
  local ok, file = pcall(function()
    if prepareRestart(ticket) then return io.open(ticket, "wb") end
  end)
  if not ok or not file then
    app.alert { title = "Restart Aseprite", text = {
      "Could not restart Aseprite automatically.",
      "Quit and reopen Aseprite to apply the new settings."
    } }
    return
  end

  -- Exit asks about unsaved documents. Cancel can leave the command result
  -- successful even though a modified document is still open.
  local quitting = app.command.Exit()
  for _, sprite in ipairs(app.sprites) do
    if sprite.isModified then quitting = false end
  end
  if quitting then file:write("restart") end
  file:close()
  if not quitting then
    os.remove(ticket)
    return
  end

  -- Aseprite can ignore Exit while a background job is running. If its UI
  -- keeps processing events, disarm the restart before a later normal quit.
  local guard
  guard = Timer {
    interval = 1,
    ontick = function()
      guard:stop()
      os.remove(ticket)
    end
  }
  guard:start()
end

local function checkScreenScaling()
  local general = app.preferences.general
  if general.screen_scale ~= 2 or general.ui_scale ~= 1 then return true end
  while true do
    local choice = app.alert {
      title = "CRT Monitor - Aseprite Scaling",
      text = {
        "Before we can begin, let's adjust Aseprite's scaling.",
        "Screen Scaling is set to 200% and UI Element Scaling to 100%.",
        "Swap these settings to show the CRT monitor at its true size."
      },
      buttons = { "Set", "Why?" }
    }
    if choice == 1 then break end
    if choice ~= 2 then return false end
    app.alert {
      title = "Why Swap These Settings?",
      text = {
        "At 200% Screen Scaling, Aseprite doubles every pixel,",
        "so the CRT monitor appears twice as large as intended.",
        "",
        "Swapping the settings keeps menus, tools, and panels",
        "the same size. The monitor can then show every pixel",
        "and scanline at its true size. Your artwork stays the same."
      },
      buttons = "OK"
    }
  end

  general.screen_scale = 1
  general.ui_scale = 2
  local choice = app.alert {
    title = "Restart Aseprite",
    text = {
      "Screen Scaling is set to 100% and UI Element Scaling to 200%.",
      "Restart Aseprite for the changes to take effect."
    },
    buttons = { "Restart" }
  }
  if choice == 1 then restartAseprite() end
  return false
end

-- VICE goes on to the bitmap mode and palette. MAME starts the monitor.
local function showEmulationDialog()
  local identified = identifyPixels(app.sprite, app.frame and app.frame.frameNumber or 1)
  local suggested = identified and (identified.kind == "C64" and "VICE" or "MAME")
  local dialog = Dialog {
    title = "First-Time Document Setup - " .. shortDocumentName(app.sprite)
  }

  dialog:label { text = "Emulation" }
  dialog:newrow()
  dialog:separator { text = "" }
  dialog:newrow()
  dialog:label { text = "1. VICE (Commodore 64)" .. (suggested == "VICE" and " - suggested" or "") }
  dialog:newrow()
  dialog:label { text = "C64 art through VICE's PAL CRT, with clash checks and PRG export." }
  dialog:newrow()
  dialog:button {
    text = "VICE (Commodore 64)",
    hexpand = true,
    focus = suggested == "VICE",
    onclick = function()
      emulation = "VICE"
      dialog:close()
      showVICESetupDialog()
    end
  }
  dialog:newrow()
  dialog:label { text = "2. MAME (Arcade)" .. (suggested == "MAME" and " - suggested" or "") }
  dialog:newrow()
  dialog:label { text = "Any art in its own colors through MAME 0.289's CRT-Geom Deluxe." }
  dialog:newrow()
  dialog:button {
    text = "MAME (Arcade)",
    hexpand = true,
    focus = suggested == "MAME",
    onclick = function()
      emulation = "MAME"
      managedPaletteSprite = nil
      saveDocumentProfile(app.sprite, false)
      dialog:close()
      renderImage(makeActiveFrameImage, "active-frame", true)
    end
  }
  dialog:newrow()
  dialog:separator { text = "" }
  dialog:newrow()
  dialog:label { text = "These settings are saved with the document." }
  dialog:newrow()
  dialog:label { text = 'When CRT Monitor is active, press "Document Info" to manage them.' }

  dialog:show { wait = false }
end

-- Multicolor art drawn in logical pixels, 160 wide or with Aseprite's 2:1
-- pixel ratio (Sprite Properties' Double-wide Pixels), renders with its pixel
-- widths doubled. The document decides; the monitor has no switch for it, and
-- a 2:1 setting saved by 2.0 or earlier is ignored.
local function drawsLogicalPixels(sprite)
  local ratio = sprite and sprite.pixelRatio
  return sprite ~= nil and (sprite.width == 160 or (ratio ~= nil and ratio.width == 2 * ratio.height))
end

showVICESetupDialog = function()
  local sprite = app.sprite
  local dialog
  dialog = Dialog {
    title = "First-Time Document Setup - " .. shortDocumentName(app.sprite)
  }
  -- The bitmap mode, as the chosen palette path saves it.
  local function applyGeometry()
    bitmapMode = dialog.data.bitmap_mode
  end

  -- Attached widget labels reserve a form column for the entire dialog.
  dialog:label { text = "Bitmap mode" }
  dialog:newrow()
  dialog:combobox {
    id = "bitmap_mode",
    options = { "Multicolor", "Hires" },
    option = bitmapMode
  }
  dialog:newrow()
  dialog:separator { text = "" }
  dialog:newrow()
  dialog:label {
    text = "1. Remap palette to VICE"
  }
  dialog:newrow()
  dialog:label {
    text = "Destructively remaps your artwork to VICE's default colors."
  }
  dialog:newrow()
  dialog:label {
    text = "Requires 16 colors or fewer across all layers and frames."
  }
  dialog:newrow()
  dialog:button {
    text = "Remap palette to VICE",
    hexpand = true,
    onclick = function()
      if app.sprite ~= sprite then
        app.alert("Return to the original document to finish setup.")
        return
      end
      local previousMode = bitmapMode
      applyGeometry()
      if not remapSpriteToCurrentPalette() then
        bitmapMode = previousMode
        return
      end
      dialog:close()
      renderImage(makeActiveFrameImage, "active-frame", true)
    end
  }
  dialog:newrow()
  dialog:label {
    text = "2. Your own palette"
  }
  dialog:newrow()
  dialog:label {
    text = "Preserves your pixels and palette for a non-destructive preview."
  }
  dialog:newrow()
  dialog:label {
    text = "Previews with more than 16 colors are shown without CRT effects."
  }
  dialog:newrow()
  dialog:button {
    text = "Your own palette",
    hexpand = true,
    onclick = function()
      if app.sprite ~= sprite then
        app.alert("Return to the original document to finish setup.")
        return
      end
      applyGeometry()
      managedPaletteSprite = nil
      saveDocumentProfile(sprite, false)
      dialog:close()
      renderImage(makeActiveFrameImage, "active-frame", true)
    end
  }
  dialog:newrow()
  dialog:button {
    text = "Cancel",
    hexpand = true,
    onclick = function()
      dialog:close()
    end
  }

  dialog:show { wait = false }
end

refreshAdvancedPalette = function()
  -- The helper's --palette, in process: cheap enough to follow a slider.
  if CRTMonitor and CRTMonitor.palette then
    local ok, image = pcall(CRTMonitor.palette, { emulation = "VICE", vice = live.viceOptions() })
    advancedPaletteImage = ok and image or nil
    if not ok then print("CRT Monitor: " .. tostring(image)) end
    live.repaintPalette()
    return
  end
  if not app.fs.isFile(Helper.path) then
    advancedPaletteImage = nil
    return
  end

  local outputPath = app.fs.joinPath(app.fs.tempPath, "c64-picture-workshop-display-palette.pam")
  local configurationPath = app.fs.joinPath(app.fs.tempPath, "c64-picture-workshop-display-palette.json")
  local ok = false
  if writeVICEConfiguration(configurationPath, viceSettings) then
    ok = Helper.run({ { "--palette", outputPath, "--config", configurationPath } })
  end
  os.remove(configurationPath)
  local loaded, image = false, nil
  if ok and app.fs.isFile(outputPath) then
    loaded, image = pcall(Helper.loadImage, outputPath)
  end
  os.remove(outputPath)
  advancedPaletteImage = loaded and image or nil
  live.repaintPalette()
end

currentDisplayPalette = function(refresh)
  if refresh then
    refreshAdvancedPalette()
  end
  if not advancedPaletteImage then
    app.alert("CRT Monitor could not generate the current DisplayKit palette.")
    return nil
  end

  local palette = Palette(17)
  for index = 0, 15 do
    local pixel = advancedPaletteImage:getPixel(index * 16, 0)
    palette:setColor(index, Color {
      r = app.pixelColor.rgbaR(pixel),
      g = app.pixelColor.rgbaG(pixel),
      b = app.pixelColor.rgbaB(pixel),
      a = 255
    })
  end
  palette:setColor(16, Color { r = 0, g = 0, b = 0, a = 0 })
  return palette
end

updateManagedDocumentPalette = function()
  local sprite = managedPaletteSprite
  if not sprite or sprite ~= app.sprite or sprite.colorMode ~= ColorMode.INDEXED then
    return
  end

  local palette = currentDisplayPalette(false)
  if not palette then
    return
  end

  app.transaction("Update CRT Monitor Palette", function()
    sprite.transparentColor = 16
    sprite:setPalette(palette)
  end)
end

local function isClashLayer(layer)
  return layer.isImage and not layer.isTilemap
      and (layer.name:lower() == "color clashes"
          or layer.properties(extensionPropertyKey).colorClashes == true)
end

local function findClashLayer(layers)
  for _, layer in ipairs(layers) do
    if isClashLayer(layer) then return layer end
    if layer.isGroup then
      local found = findClashLayer(layer.layers)
      if found then return found end
    end
  end
end

local function findLayer(layers, matches)
  for _, layer in ipairs(layers) do
    if matches(layer) then return layer end
    if layer.isGroup then
      local found = findLayer(layer.layers, matches)
      if found then return found end
    end
  end
end

-- Every match in stacking order, bottom to top, including layers in groups.
local function findLayers(layers, matches, result)
  result = result or {}
  for _, layer in ipairs(layers) do
    if matches(layer) then table.insert(result, layer) end
    if layer.isGroup then findLayers(layer.layers, matches, result) end
  end
  return result
end

local function isSwitchLayer(layer)
  return layer.name:find("SWITCH", 1, true) ~= nil
end

-- Cells of the SWITCH layers still identical to this layer are marked in an
-- "Untouched cells" annotation layer, tracking which cells remain to retouch.
local function isUntouchedCellsSource(layer)
  return layer.isImage and not layer.isTilemap and layer.name:lower() == "converted original"
end

local function isUntouchedCellsLayer(layer)
  return layer.isImage and not layer.isTilemap
      and layer.properties(extensionPropertyKey).untouchedCells == true
end

local function isAnnotationLayer(layer)
  return isClashLayer(layer) or isUntouchedCellsLayer(layer)
end

local function isUntouchedCellsDestination(layer)
  return isSwitchLayer(layer) and layer.isImage and not layer.isTilemap and not isAnnotationLayer(layer)
end

local function imageLayers(layers, result)
  for _, layer in ipairs(layers) do
    if layer.isGroup then
      imageLayers(layer.layers, result)
    elseif layer.isImage and not layer.isTilemap and not isAnnotationLayer(layer) then
      table.insert(result, layer)
    end
  end
end

local function layerVisibilitySignature(sprite)
  if not sprite then
    return nil
  end

  local values = {}
  local function appendLayerVisibility(layers)
    for _, layer in ipairs(layers) do
      if not isAnnotationLayer(layer) then
        table.insert(values, layer.isVisible and "1" or "0")
      end
      if layer.isGroup then
        appendLayerVisibility(layer.layers)
      end
    end
  end
  appendLayerVisibility(sprite.layers)
  return table.concat(values, "")
end

-- Everything a monitor render reads from the document except layer names.
-- Layer Properties commits a rename on each keystroke; re-rendering for it
-- would reopen the monitor and switch documents, taking keyboard focus from
-- the name field so the next keys run shortcuts. Image.version does not change
-- on edits, so visible cels contribute their pixels. nil means always render:
-- tileset edits do not change a tilemap cel's image.
local function previewContentSignature(sprite, frameNumber)
  if not sprite or not frameNumber then return nil end
  local ratio = sprite.pixelRatio
  local parts = { sprite.width, sprite.height, sprite.colorMode, sprite.transparentColor, ratio.width, ratio.height }
  local palette = sprite.palettes[1]
  if palette then
    for index = 0, #palette - 1 do table.insert(parts, palette:getColor(index).rgbaPixel) end
  end
  local function append(layers, parentVisible)
    for _, layer in ipairs(layers) do
      if not isAnnotationLayer(layer) then
        local visible = parentVisible and layer.isVisible
        if not visible then
          table.insert(parts, layer.id .. "-")
        elseif layer.isTilemap then
          return false
        else
          table.insert(parts, string.format("%d+%s:%s:%s", layer.id, tostring(layer.isReference),
              tostring(layer.opacity), tostring(layer.blendMode)))
          local cel = layer.isImage and layer:cel(frameNumber)
          if cel then
            local bounds = cel.bounds
            table.insert(parts, string.format("%d,%d,%d,%d:%d:%d", bounds.x, bounds.y, bounds.width,
                bounds.height, cel.opacity, cel.zIndex))
            table.insert(parts, cel.image.bytes)
          end
        end
        if layer.isGroup and append(layer.layers, visible) == false then return false end
      end
    end
  end
  if append(sprite.layers, true) == false then return nil end
  return table.concat(parts, "|")
end

local function sourcePixelColor(image, value, palette, sprite, layer)
  if image.colorMode == ColorMode.RGB then
    return app.pixelColor.rgbaR(value), app.pixelColor.rgbaG(value),
           app.pixelColor.rgbaB(value), app.pixelColor.rgbaA(value)
  end
  if image.colorMode == ColorMode.GRAY then
    local gray = app.pixelColor.grayaV(value)
    return gray, gray, gray, app.pixelColor.grayaA(value)
  end
  if image.colorMode == ColorMode.INDEXED then
    if layer.isTransparent and value == sprite.transparentColor then
      return 0, 0, 0, 0
    end
    if value >= #palette then
      return nil
    end
    local color = palette:getColor(value)
    return color.red, color.green, color.blue, color.alpha
  end
  return nil
end

local function colorKey(red, green, blue)
  return red .. ":" .. green .. ":" .. blue
end

-- First-time setup's suggestion, from the frame's visible artwork as VICE's
-- monitor would judge it: more than 16 colors or partial transparency shows
-- without CRT effects under VICE, so it reads as arcade art, and anything
-- else as C64 art. Only the pixels that show count: layers are read from the
-- top, and a pixel covered by an opaque one above it is skipped, so a
-- high-color original under finished C64 art does not count. References are
-- left out, since C64 artists keep a high-color original beside their work,
-- and so are annotation layers. Returns nil for a frame with no opaque pixels.
identifyPixels = function(sprite, frameNumber)
  if not sprite then return nil end
  local palette = sprite.palettes[1]
  local layers = {}
  local function collect(list, visible)
    for _, layer in ipairs(list) do
      local shown = visible and layer.isVisible
      if layer.isGroup then
        collect(layer.layers, shown)
      elseif shown and layer.isImage and not layer.isTilemap and not layer.isReference
          and not isAnnotationLayer(layer) then
        layers[#layers + 1] = layer
      end
    end
  end
  collect(sprite.layers, true)

  local width, height = sprite.width, sprite.height
  local covered, seen, count = {}, {}, 0
  for index = #layers, 1, -1 do
    local layer = layers[index]
    local cel = layer:cel(frameNumber)
    if cel then
      local left, top = cel.position.x, cel.position.y
      for pixel in cel.image:pixels() do
        local x, y = left + pixel.x, top + pixel.y
        local key = y * width + x
        if x >= 0 and y >= 0 and x < width and y < height and not covered[key] then
          local red, green, blue, alpha = sourcePixelColor(cel.image, pixel(), palette, sprite, layer)
          if red and alpha ~= 0 then
            if alpha ~= 255 then return { kind = "Arcade", reason = "partial transparency" } end
            covered[key] = true
            local color = colorKey(red, green, blue)
            if not seen[color] then
              seen[color] = true
              count = count + 1
              if count > 16 then return { kind = "Arcade", reason = "over 16 colors" } end
            end
          end
        end
      end
    end
  end
  if count == 0 then return nil end
  return { kind = "C64", colors = count }
end

local function removeTemporaryFiles(...)
  for index = 1, select("#", ...) do
    local path = select(index, ...)
    if app.fs.isFile(path) then
      os.remove(path)
    end
  end
end

local function documentSourceColors(sprite, layers)
  local palette = sprite.palettes[1]
  if not palette then
    return nil
  end

  local colors = {}
  local seen = {}
  for _, layer in ipairs(layers) do
    if layer.opacity ~= 255 or layer.blendMode ~= BlendMode.NORMAL then
      return nil
    end
    for _, frame in ipairs(sprite.frames) do
      local cel = layer:cel(frame.frameNumber)
      if cel then
        for pixel in cel.image:pixels() do
          local red, green, blue, alpha = sourcePixelColor(cel.image, pixel(), palette, sprite, layer)
          if not red or (alpha ~= 0 and alpha ~= 255) then
            return nil
          end
          if alpha == 255 then
            local key = colorKey(red, green, blue)
            if not seen[key] then
              seen[key] = true
              table.insert(colors, { key = key, red = red, green = green, blue = blue })
              if #colors > 16 then
                return nil
              end
            end
          end
        end
      end
    end
  end
  return #colors > 0 and colors or nil
end

local function mappedColorIndices(colors)
  local source = Image(#colors, 1, ColorMode.RGB)
  for index, color in ipairs(colors) do
    source:drawPixel(index - 1, 0, app.pixelColor.rgba(color.red, color.green, color.blue, 255))
  end

  local inputPath = app.fs.joinPath(app.fs.tempPath, "crt-monitor-document-colors.png")
  local outputPath = app.fs.joinPath(app.fs.tempPath, "crt-monitor-document-indices.pam")
  removeTemporaryFiles(inputPath, outputPath)
  local saved = pcall(function()
    source:saveAs(inputPath)
  end)
  if not saved then
    removeTemporaryFiles(inputPath, outputPath)
    return nil
  end
  if not Helper.run({ { inputPath, outputPath } }) or not app.fs.isFile(outputPath) then
    removeTemporaryFiles(inputPath, outputPath)
    return nil
  end

  local loaded, mapped = pcall(Helper.loadImage, outputPath)
  removeTemporaryFiles(inputPath, outputPath)
  if not loaded or not mapped or mapped.width ~= #colors or mapped.height ~= 1 then
    return nil
  end
  local indices = {}
  for index, color in ipairs(colors) do
    local targetIndex = mapped:getPixel(index - 1, 0)
    if targetIndex > 15 then
      return nil
    end
    indices[color.key] = targetIndex
  end
  return indices
end

local function remappedIndexedImage(image, palette, sprite, layer, indices)
  local copy = Image(ImageSpec {
    width = image.width,
    height = image.height,
    colorMode = ColorMode.INDEXED,
    transparentColor = 16
  })
  for pixel in copy:pixels() do
    local red, green, blue, alpha = sourcePixelColor(image, image:getPixel(pixel.x, pixel.y), palette, sprite, layer)
    if not red or (alpha ~= 0 and alpha ~= 255) then
      return nil
    end
    if alpha == 0 then
      pixel(16)
    else
      local targetIndex = indices[colorKey(red, green, blue)]
      if targetIndex == nil then
        return nil
      end
      pixel(targetIndex)
    end
  end
  return copy
end

local function remappedDocumentCels(sprite)
  local layers = {}
  imageLayers(sprite.layers, layers)
  local colors = documentSourceColors(sprite, layers)
  if not colors then
    return nil
  end
  local indices = mappedColorIndices(colors)
  if not indices then
    return nil
  end

  local palette = sprite.palettes[1]
  local images = {}
  local cels = {}
  for _, layer in ipairs(layers) do
    local imagesForLayerKind = images[layer.isTransparent and "transparent" or "background"]
    if not imagesForLayerKind then
      imagesForLayerKind = {}
      images[layer.isTransparent and "transparent" or "background"] = imagesForLayerKind
    end
    for _, frame in ipairs(sprite.frames) do
      local cel = layer:cel(frame.frameNumber)
      if cel then
        local remapped = imagesForLayerKind[cel.image]
        if not remapped then
          remapped = remappedIndexedImage(cel.image, palette, sprite, layer, indices)
          if not remapped then
            return nil
          end
          imagesForLayerKind[cel.image] = remapped
        end
        table.insert(cels, { layer = layer, frameNumber = frame.frameNumber, image = remapped })
      end
    end
  end
  return cels
end

remapSpriteToCurrentPalette = function()
  local sprite = app.sprite
  if not sprite then
    app.alert("Open an image before converting it to the DisplayKit palette.")
    return false
  end
  if not app.fs.isFile(Helper.path) then
    app.alert("The selected crtdisplaykit executable does not exist.")
    return false
  end

  local cels = nil
  if managedPaletteSprite ~= sprite then
    cels = remappedDocumentCels(sprite)
    if not cels then
      app.alert {
        title = "CRT Monitor - Could not remap to VICE",
        text = {
          "Use up to 16 colors across all layers and frames.",
          "Hidden layers and reference images count, too.",
          "Use Normal blending and 100% layer opacity.",
          "Pixels must be fully opaque or fully transparent.",
          "",
          "If you have multiple layers, try flattening a copy",
          "of the document first to keep the original intact.",
          'Or select "Your own palette" to skip remapping.'
        },
        buttons = "OK"
      }
      return false
    end
  end

  local palette = currentDisplayPalette(true)
  if not palette then
    return false
  end

  if sprite.colorMode ~= ColorMode.INDEXED then
    local indexed = app.command.ChangePixelFormat { format = "indexed" }
    if indexed == false then
      app.alert("CRT Monitor could not convert the document to Indexed color.")
      return false
    end
  end

  app.transaction("Convert to CRT Monitor Palette", function()
    sprite.transparentColor = 16
    sprite:setPalette(palette)
    if cels then
      for _, entry in ipairs(cels) do
        local cel = entry.layer:cel(entry.frameNumber)
        if cel then
          cel.image = entry.image
        end
      end
    end
    sprite.properties(extensionPropertyKey, sessionProfile(true))
  end)
  managedPaletteSprite = sprite
  return true
end

local function doubleHorizontalPixels(image)
  local spec = ImageSpec(image.spec)
  spec.width = image.width * 2
  local expanded = Image(spec)

  for pixel in image:pixels() do
    local x = pixel.x * 2
    local value = pixel()
    expanded:drawPixel(x, pixel.y, value)
    expanded:drawPixel(x + 1, pixel.y, value)
  end

  return expanded
end

-- Laced pictures. A laced multicolor picture is two
-- bitmaps the VIC-II alternates every frame, the second shifted one hires pixel
-- right with $D016. The artist paints the intent, the hires picture the pair
-- reconstructs; the monitor splits it back into the two phases.

-- CRTDisplayKit's C64RelatedPhasePreparation.evenColumnPairingBias: how much
-- more often a pixel equals its right neighbor from an even column than from an
-- odd one. A phase whose double-wide pixels start on even columns scores high.
function laced.pairingBias(image)
  if image.width < 3 then return nil end
  local evenMatches, evenPairs, oddMatches, oddPairs = 0, 0, 0, 0
  local previous = nil
  for pixel in image:pixels() do
    local value = pixel()
    if pixel.x > 0 then
      -- The pair (x - 1, x) starts on an even column when x is odd.
      if pixel.x % 2 == 1 then
        evenPairs = evenPairs + 1
        if value == previous then evenMatches = evenMatches + 1 end
      else
        oddPairs = oddPairs + 1
        if value == previous then oddMatches = oddMatches + 1 end
      end
    end
    previous = value
  end
  return evenMatches / evenPairs - oddMatches / oddPairs
end

-- Which phase, 1 or 2, owns the intent's even columns, decided as
-- CRTDisplayKit's evenColumnPhaseIndex decides it. An inconclusive pair keeps
-- DisplayKit's convention that phase B, the second, owns them.
function laced.evenColumnPhase(first, second)
  local firstBias, secondBias = laced.pairingBias(first), laced.pairingBias(second)
  if firstBias and secondBias and math.abs(firstBias - secondBias) >= 0.02 then
    return firstBias > secondBias and 1 or 2
  end
  return 2
end

-- CRTDisplayKit's reconstructIntent: even columns from one phase, odd columns
-- from the other.
function laced.reconstruct(evenColumns, oddColumns)
  local intent = Image(evenColumns)
  for pixel in intent:pixels() do
    if pixel.x % 2 == 1 then
      pixel(oddColumns:getPixel(pixel.x, pixel.y))
    end
  end
  return intent
end

-- The inverse of laced.reconstruct: reconstructing the two phases gives
-- the intent back exactly. Each phase shows its own columns two pixels wide,
-- the even phase on the normal grid and the odd phase one pixel to the right.
-- The odd phase's column 0 has no column before it and repeats the intent's
-- own pixel. The intent does not record what the hardware shows at the shifted
-- phase's edges - the background color where the shift opens a gap, and the
-- border over the pixel it pushes out - so a phase split from a picture with
-- its border can differ from the original there, one column on each side.
function laced.split(intent)
  local width = intent.width
  local even, odd = Image(intent.spec), Image(intent.spec)
  for pixel in intent:pixels() do
    local x, y, value = pixel.x, pixel.y, pixel()
    if x % 2 == 0 then
      even:drawPixel(x, y, value)
      if x + 1 < width then even:drawPixel(x + 1, y, value) end
      if x == 0 then odd:drawPixel(0, y, value) end
    else
      odd:drawPixel(x, y, value)
      if x + 1 < width then odd:drawPixel(x + 1, y, value) end
    end
  end
  return even, odd
end

-- sRGB pairs averaged in linear light, which is what the eye integrates the
-- phases into at 50 Hz, as C64 Graphics Explorer's PNG still of a laced pair.
-- Indexed by first * 256 + second for each 8-bit channel.
function laced.mixLookup()
  if laced.mixTable then return laced.mixTable end
  local linear = {}
  for value = 0, 255 do
    local c = value / 255
    linear[value] = c <= 0.04045 and c / 12.92 or ((c + 0.055) / 1.055) ^ 2.4
  end
  local mix = {}
  for first = 0, 255 do
    for second = 0, 255 do
      local average = (linear[first] + linear[second]) / 2
      local encoded = average <= 0.0031308 and average * 12.92 or 1.055 * average ^ (1 / 2.4) - 0.055
      mix[first * 256 + second] = math.floor(encoded * 255 + 0.5)
    end
  end
  laced.mixTable = mix
  return mix
end

-- The blend of a laced preview's two rendered phases, made the first time it
-- is needed. The renders are RGB, red in the low byte; alpha is the first's.
function laced.blend(preview)
  if preview.blend then return preview.blend end
  local mix = laced.mixLookup()
  local second = preview.phases[2]
  local blend = Image(preview.phases[1])
  for pixel in blend:pixels() do
    local a = pixel()
    local b = second:getPixel(pixel.x, pixel.y)
    if a ~= b then
      pixel((a & 0xff000000)
          | (mix[((a >> 16) & 0xff) * 256 + ((b >> 16) & 0xff)] << 16)
          | (mix[((a >> 8) & 0xff) * 256 + ((b >> 8) & 0xff)] << 8)
          | mix[(a & 0xff) * 256 + (b & 0xff)])
    end
  end
  preview.blend = blend
  return blend
end

-- What the monitor and 2x Detail draw: a laced render's current phase while it
-- flickers, its blend when it does not, and any other render as it is.
function laced.monitorImage(rendered)
  local preview = laced.preview
  if not preview then return rendered end
  if laced.flicker then return preview.phases[laced.phaseIndex] end
  return laced.blend(preview)
end

-- A picture file as an RGB image, whatever its pixel format, without opening
-- it as a document.
function laced.loadRGBImage(path)
  local image = Image { fromFile = path }
  if not image then error("Aseprite could not read " .. app.fs.fileName(path) .. ".", 0) end
  if image.colorMode == ColorMode.RGB then return image end
  local rgb = Image(image.width, image.height, ColorMode.RGB)
  local gray = image.colorMode == ColorMode.GRAY
  local colors = {}
  if not gray then
    local palette = Palette { fromFile = path }
    for index = 0, #palette - 1 do colors[index] = palette:getColor(index).rgbaPixel end
  end
  local clear = app.pixelColor.rgba(0, 0, 0, 0)
  for pixel in image:pixels() do
    local value = pixel()
    local color
    if gray then
      local level = app.pixelColor.grayaV(value)
      color = app.pixelColor.rgba(level, level, level, app.pixelColor.grayaA(value))
    else
      color = colors[value] or clear
    end
    rgb:drawPixel(pixel.x, pixel.y, color)
  end
  return rgb
end

-- Reconstructs a laced pair's intent, maps it to canonical C64 indices with
-- crtdisplaykit's indexed export, and opens it as the Intent layer of a new
-- Indexed document whose monitor profile marks it laced.
function laced.importPair(firstPath, secondPath)
  local first, second = laced.loadRGBImage(firstPath), laced.loadRGBImage(secondPath)
  if first.width ~= second.width or first.height ~= second.height then
    error(string.format("The phases differ in size: %dx%d and %dx%d.",
        first.width, first.height, second.width, second.height), 0)
  end
  local intent
  if laced.evenColumnPhase(first, second) == 1 then
    intent = laced.reconstruct(first, second)
  else
    intent = laced.reconstruct(second, first)
  end

  renderSequence = renderSequence + 1
  local stem = app.fs.joinPath(app.fs.tempPath, "crt-monitor-laced-import-" .. renderSequence)
  local intentPath, indexedPath = stem .. "-intent.png", stem .. "-indexed.pam"
  removeTemporaryFiles(intentPath, indexedPath)
  local mapped, indexed = pcall(function()
    intent:saveAs(intentPath)
    local succeeded, errors = Helper.run({ { intentPath, indexedPath } })
    if not succeeded or not app.fs.isFile(indexedPath) then
      for _, line in ipairs(errors or {}) do print("crtdisplaykit: " .. line) end
      error("crtdisplaykit could not map the intent to C64 colors. It takes at most 16 colors and no partial transparency.", 0)
    end
    return Helper.loadImage(indexedPath)
  end)
  removeTemporaryFiles(intentPath, indexedPath)
  if not mapped then error(indexed, 0) end

  local previousSprite, previousLayer, previousFrame = app.sprite, app.layer, app.frame
  local sprite
  local ok, failure = pcall(function()
    sprite = Sprite(ImageSpec {
      width = indexed.width,
      height = indexed.height,
      colorMode = ColorMode.INDEXED,
      transparentColor = 16
    })
    app.sprite = sprite
    app.transaction("Import Laced Pair", function()
      sprite:setPalette(canonicalDocumentPalette())
      sprite.layers[1].name = "Intent"
      -- Copied into an image of the document's own spec, so black at index 0
      -- stays opaque beside transparency at 16.
      local image = Image(sprite.spec)
      for pixel in indexed:pixels() do
        image:drawPixel(pixel.x, pixel.y, pixel())
      end
      sprite.cels[1].image = image
      -- The intent is hires-wide: no 2:1 pixels, and clash checks do not apply.
      sprite.properties(extensionPropertyKey, documentProfile(false, {
        emulation = "VICE",
        bitmapMode = "Multicolor",
        presentationScale = 2,
        trueAspect = true,
        autoRefresh = true,
        clashCheck = false,
        cellOutline = false,
        laced = true,
        lacedFlicker = true
      }, defaultVICESettings()))
    end)
    app.refresh()
  end)
  if not ok then
    if sprite then sprite:close() end
    if previousSprite then
      app.sprite, app.layer, app.frame = previousSprite, previousLayer, previousFrame
    end
    error(failure, 0)
  end
  return sprite
end

function laced.showImportDialog()
  if laced.importDialog then return end
  local dialog
  dialog = Dialog {
    title = "Import Laced Pair",
    onclose = function()
      if laced.importDialog == dialog then laced.importDialog = nil end
    end
  }
  dialog:label { text = "The two phases of a laced multicolor picture, in either order." }
  dialog:newrow()
  dialog:file { id = "first", label = "Phase 1", open = true, filetypes = { "png" } }
  dialog:newrow()
  dialog:file { id = "second", label = "Phase 2", open = true, filetypes = { "png" } }
  dialog:newrow()
  dialog:label { text = "Opens the reconstructed picture as the Intent layer of a new document." }
  dialog:newrow()
  dialog:button {
    text = "Import",
    onclick = function()
      local first, second = dialog.data.first, dialog.data.second
      if not first or not second or not app.fs.isFile(first) or not app.fs.isFile(second) then
        app.alert { title = "Import Laced Pair", text = "Choose both phases first.", buttons = "OK" }
        return
      end
      dialog:close()
      local ok, failure = pcall(laced.importPair, first, second)
      if not ok then
        app.alert { title = "Import Laced Pair", text = "Could not import the pair: " .. tostring(failure), buttons = "OK" }
      end
    end
  }
  dialog:button { text = "Cancel", onclick = function() dialog:close() end }
  laced.importDialog = dialog
  dialog:show { wait = false }
end

-- Export's names for a laced picture's phases: the chosen name, less any
-- -lace1 or -lace2 it already ends in, with each phase's suffix. Phase 1 is
-- the unshifted one; Import Laced Pair reads them back in either order.
function laced.phasePaths(chosenPath)
  local folder = app.fs.filePath(chosenPath)
  local title = app.fs.fileTitle(chosenPath):gsub("%-lace[12]$", "")
  return app.fs.joinPath(folder, title .. "-lace1.png"), app.fs.joinPath(folder, title .. "-lace2.png")
end

-- Saves the current frame's phases, split as the monitor splits them for a
-- render. Captured again, as a PRG export is, since the monitor can be stale
-- with Auto-refresh off. The PNGs keep the document's own colors, which are
-- VICE's in a managed palette, and are the plain phases: nothing checks that
-- each is a valid multicolor bitmap. Returns false and a reason on failure.
function laced.savePhases(firstPath, secondPath)
  local source, _, palette, unprocessed = makeActiveFrameImage()
  if not source then return false, "Could not capture the current frame." end
  if unprocessed then
    return false, type(unprocessed) == "string" and "Phases not saved: " .. unprocessed .. "."
        or "The phases need 16 colors or fewer and no partial transparency."
  end
  local phases = table.pack(laced.split(source))
  local saved, failure = pcall(function()
    for index, path in ipairs({ firstPath, secondPath }) do
      if palette then
        phases[index]:saveAs { filename = path, palette = palette }
      else
        phases[index]:saveAs(path)
      end
    end
  end)
  if not saved then return false, "Could not save the phases: " .. tostring(failure) end
  return true
end

local function opaqueRenderCopy(image)
  local copy = Image(image)
  if copy.colorMode == ColorMode.INDEXED then
    local transparentColor = copy.spec.transparentColor
    for pixel in copy:pixels() do
      if pixel() == transparentColor then
        pixel(0)
      end
    end
    return copy
  end

  for pixel in copy:pixels() do
    local value = pixel()
    local alpha = copy.colorMode == ColorMode.RGB
        and app.pixelColor.rgbaA(value)
        or app.pixelColor.grayaA(value)
    if alpha == 0 then
      if copy.colorMode == ColorMode.RGB then
        pixel(app.pixelColor.rgba(0, 0, 0, 255))
      else
        pixel(app.pixelColor.graya(0, 255))
      end
    elseif alpha ~= 255 then
      return nil
    end
  end
  return copy
end

local function fitsC64Preview(image)
  local seen = {}
  local count = 0
  for pixel in image:pixels() do
    local value = pixel()
    if image.colorMode == ColorMode.INDEXED then
      if value < 0 or value > 15 then
        return false
      end
    elseif not seen[value] then
      seen[value] = true
      count = count + 1
      if count > 16 then
        return false
      end
    end
  end
  return true
end

-- Why an RGB composite skips CRT processing, for the Document Info window and
-- PRG export. opaque is opaqueRenderCopy's result, nil after partial
-- transparency.
local function unprocessedReason(image, opaque)
  if not opaque then
    for pixel in image:pixels() do
      local alpha = app.pixelColor.rgbaA(pixel())
      if alpha ~= 0 and alpha ~= 255 then
        return string.format("partial transparency at %d,%d", pixel.x, pixel.y)
      end
    end
    return "partial transparency"
  end
  local seen, count = {}, 0
  for pixel in opaque:pixels() do
    local value = pixel()
    if not seen[value] then
      seen[value] = true
      count = count + 1
    end
  end
  return string.format("%d colors (max 16)", count)
end

-- VICE's PAL pixel aspect, as its GTK3 window multiplies it in float32.
local palPixelAspect = string.unpack("f", string.pack("f", 0.93650794))

local function unprocessedPreviewImage(image, scale)
  scale = scale or presentationScale
  local width = image.width * scale
  local height = image.height * scale
  if trueAspect then
    -- Match VICE's window so revealing a reference keeps the same monitor
    -- size: true aspect narrows it and rounds up to whole pixels. Only
    -- nearest-neighbor scaling is applied.
    width = math.ceil(string.unpack("f", string.pack("f", width * palPixelAspect)))
  end
  -- Image:resize mutates its receiver and returns no image.
  local preview = Image(image)
  preview:resize {
    width = width,
    height = height,
    method = "nearest"
  }
  return preview
end

showAboutDialog = function()
  if dialogs.about then
    dialogs.about:close()
  end

  local dialog = Dialog {
    title = "About",
    onclose = function()
      dialogs.about = nil
    end
  }

  dialog:label {
    text = CRTMonitor and "CRT Monitor Native" or "CRT Monitor"
  }
  dialog:label {
    text = "Version " .. extensionVersion .. (angeldayFeatures and " angelday" or "")
  }
  dialog:separator {
    text = ""
  }
  dialog:label {
    text = "Authentic CRT emulation built on CRTDisplayKit,"
  }
  dialog:newrow()
  dialog:label {
    text = "with two emulations to choose from for each document:"
  }
  dialog:newrow()
  dialog:label {
    text = "VICE 3.10's PAL CRT, for Commodore 64 art."
  }
  dialog:newrow()
  dialog:label {
    text = "MAME 0.289's CRT-Geom Deluxe, for arcade art."
  }
  dialog:button {
    text = "by József Schaffer",
    hexpand = false,
    onclick = function()
      app.command.Launch { path = authorWebsite }
    end
  }

  dialogs.about = dialog
  dialog:show { wait = false }
end

showSaveRenderedPNG = function(rendered, parentDialog)
  local dialog = Dialog {
    title = "Save Rendered PNG",
    parent = parentDialog or dialogs.preview
  }

  dialog:file {
    id = "output_path",
    label = "PNG",
    save = true,
    filename = defaultExportPath(previewSprite),
    filetypes = { "png" }
  }
  dialog:button {
    text = "Save PNG",
    onclick = function()
      local outputPath = dialog.data.output_path
      if not outputPath or outputPath == "" then
        return
      end
      if app.fs.fileExtension(outputPath):lower() ~= "png" then
        outputPath = outputPath .. ".png"
      end

      local saved, errorMessage = pcall(function()
        rendered:saveAs(outputPath)
      end)
      if not saved then
        app.alert {
          title = "CRT Monitor",
          text = "Could not save the rendered PNG: " .. tostring(errorMessage),
          buttons = "OK"
        }
        return
      end

      dialog:close()
    end
  }
  dialog:button {
    text = "Cancel",
    onclick = function()
      dialog:close()
    end
  }
  dialog:show { wait = false }
end

-- Always capture native artwork again: the monitor can be stale with Auto-refresh
-- off, and its displayed pixels can already be doubled or CRT-filtered.
local function runPRGExport(outputPath, borderIndex, capturedMode)
  if not previewSprite then return { can_export = false, reason = "The artwork document is no longer open." } end
  renderSequence = renderSequence + 1
  local stem = app.fs.joinPath(app.fs.tempPath, "crt-monitor-prg-" .. renderSequence)
  local inputPath, indexedPath = stem .. "-input.png", stem .. "-indexed.pam"
  capturedMode = capturedMode or bitmapMode
  removeTemporaryFiles(inputPath, indexedPath)
  local ok, result = pcall(function()
    local source, _, palette, unprocessed = makeActiveFrameImage()
    if not source then return { can_export = false, reason = "Could not capture the current frame." } end
    if unprocessed then
      -- The status label keeps the dialog's width, so a known reason replaces
      -- the general requirement rather than extending it.
      return { can_export = false, reason = type(unprocessed) == "string"
          and "PRG export blocked: " .. unprocessed .. "."
          or "PRG requires 16 colors or fewer and no partial transparency." }
    end
    if not app.fs.isFile(Helper.path) then error("The crtdisplaykit executable is missing.") end
    if palette then
      source:saveAs { filename = inputPath, palette = palette }
    else
      source:saveAs(inputPath)
    end
    -- crtdisplaykit maps the frame to canonical indices, as it does for a render.
    if not Helper.run({ { inputPath, indexedPath } }) or not app.fs.isFile(indexedPath) then
      error("crtdisplaykit could not map the frame to C64 colors.")
    end
    local picture = C64Bitmap.pictureFromImage(Helper.loadImage(indexedPath))
    local report, encoded = C64Bitmap.checkPRG(picture, capturedMode:lower(),
        capturedMode == "Multicolor" and source.width == 160 and 1 or 2)
    if outputPath and encoded then
      local file = io.open(outputPath, "wb")
      local written = file and file:write(C64Bitmap.prg(encoded, borderIndex or 0))
      local closed = file and file:close()
      if not written or not closed then error("Could not write the PRG. Check the output path.") end
    end
    return report
  end)
  removeTemporaryFiles(inputPath, indexedPath)
  if not ok then return { can_export = false, reason = tostring(result):gsub("^.-:%d+: ", "") } end
  return result
end

-- Direct VICE launch is macOS-only. Finder may omit the user's shell PATH,
-- so also check the standard Homebrew and MacPorts locations.
local function findVICEExecutable()
  local chosen = extensionPreferences.viceExecutable
  if chosen and app.fs.isFile(chosen) then return chosen end
  local directories = { "/opt/homebrew/bin", "/usr/local/bin", "/opt/local/bin" }
  for directory in (os.getenv("PATH") or ""):gmatch("[^:]+") do
    directories[#directories + 1] = directory
  end
  local names = { "x64sc", "x64" }
  for _, name in ipairs(names) do
    for _, directory in ipairs(directories) do
      local candidate = app.fs.joinPath(directory, name)
      if app.fs.isFile(candidate) then return candidate end
    end
  end
  return nil
end

-- Returns true once VICE has started, or false, the reason, and whether VICE
-- was not found.
local function launchVICE(outputPath)
  local executable = findVICEExecutable()
  if not executable then
    return false, "VICE was not found.", true
  end
  local logPath = app.fs.joinPath(app.fs.tempPath, "crt-monitor-vice.log")
  -- Check permission before detaching. Redirect every stream so the shell
  -- returns while VICE keeps running, independently of the Export dialog.
  local script = "test -x " .. Helper.shellQuote(executable) .. " && { "
      .. Helper.shellQuote(executable) .. " -autostart " .. Helper.shellQuote(outputPath)
      .. " < /dev/null > " .. Helper.shellQuote(logPath) .. " 2>&1 & }\n"
  if not Helper.shell(script) then
    -- Ask again next time, in case the chosen program is not VICE.
    if executable == extensionPreferences.viceExecutable then
      extensionPreferences.viceExecutable = nil
    end
    return false, "Could not start VICE. The PRG was saved. Check that the VICE executable can be run."
  end
  return true
end

-- Asks for the VICE program after launchVICE did not find it, remembers it,
-- and launches the PRG with it. Returns as launchVICE does; no reason means
-- the user cancelled.
local function locateVICE(outputPath)
  local program = "x64sc"
  local chosen = nil
  local dialog = Dialog { title = "Locate VICE" }
  dialog:label { text = "VICE was not found. Choose its " .. program .. " program, or x64." }
  dialog:newrow()
  dialog:label { text = "CRT Monitor remembers it for the next launch." }
  dialog:newrow()
  dialog:file { id = "vice_program", open = true, filename = program }
  dialog:newrow()
  dialog:button { text = "Launch VICE", onclick = function()
    chosen = dialog.data.vice_program
    dialog:close()
  end }
  dialog:button { text = "Cancel", onclick = function() dialog:close() end }
  dialog:show()
  if not chosen or chosen == "" or chosen == program then
    return false
  end
  if not app.fs.isFile(chosen) then
    return false, "The chosen VICE program does not exist. The PRG was saved."
  end
  extensionPreferences.viceExecutable = chosen
  return launchVICE(outputPath)
end

showExportDialog = function(rendered)
  if dialogs.export or renderInProgress then return end
  local borderIndex = 0
  local selectedMode = bitmapMode
  -- A PRG is C64 bitmap data, which MAME's art is not. A laced picture is two
  -- bitmaps, so it exports its phases instead.
  local mame = emulation == "MAME"
  local lacedPicture = not mame and laced.intent
  local dialog
  dialog = Dialog {
    title = mame and "Export" or lacedPicture and "Export - Laced" or "Export - " .. selectedMode,
    parent = dialogs.preview,
    onclose = function()
      if dialogs.export == dialog then dialogs.export = nil end
      -- Helper execution pumps UI events. Resume a refresh deferred while this
      -- dialog was open only after it releases the parent monitor.
      if pendingRenderRequest and dialogs.preview and activeFrameRefresh then
        previewRefreshTimer:start()
      end
    end
  }
  dialogs.export = dialog
  dialog:label { text = "Rendered PNG" }
  dialog:newrow()
  dialog:label { text = lacedPicture and "Saves both phases blended, including CRT effects and scaling."
      or "Saves the full render at its output size, including CRT effects." }
  dialog:newrow()
  dialog:label { text = (mame or lacedPicture) and "Excludes the brush preview and detail crop."
      or "Excludes the brush preview, clash marks, and detail crop." }
  dialog:newrow()
  dialog:button {
    text = "Save as rendered PNG...",
    onclick = function() showSaveRenderedPNG(rendered, dialog) end
  }
  if lacedPicture then
    dialog:newrow()
    dialog:separator()
    dialog:newrow()
    dialog:label { text = "Laced phases" }
    dialog:newrow()
    dialog:label { text = "Saves the current frame's two phases as plain PNGs, without CRT effects." }
    dialog:newrow()
    dialog:label { text = "Choose the -lace1 file; its -lace2 partner is saved beside it." }
    dialog:newrow()
    dialog:file {
      id = "phases_path", save = true,
      filename = defaultExportPath(previewSprite, "lace"),
      filetypes = { "png" }
    }
    dialog:newrow()
    dialog:button {
      id = "save_phases", text = "Save phases",
      onclick = function()
        local chosenPath = dialog.data.phases_path
        if not chosenPath or chosenPath == "" then return end
        local firstPath, secondPath = laced.phasePaths(chosenPath)
        if app.fs.isFile(firstPath) or app.fs.isFile(secondPath) then
          local answer = app.alert {
            title = "Export",
            text = { app.fs.fileName(firstPath) .. " or " .. app.fs.fileName(secondPath) .. " already exists.",
              "Replace them?" },
            buttons = { "Replace", "Cancel" }
          }
          if answer ~= 1 then return end
        end
        local saved, failure = laced.savePhases(firstPath, secondPath)
        if dialogs.export ~= dialog then return end
        if saved then
          dialog:close()
        else
          app.alert { title = "Export", text = failure, buttons = "OK" }
        end
      end
    }
  end
  if mame or lacedPicture then
    dialog:show { wait = false }
    return
  end
  dialog:newrow()
  dialog:separator()
  dialog:newrow()
  dialog:label { text = "Executable PRG - " .. selectedMode }
  dialog:newrow()
  dialog:label { text = "Displays the current frame in the selected C64 bitmap mode." }
  dialog:newrow()
  dialog:label { text = "No CRT effects or scaling. Load and RUN; reset to exit." }
  dialog:newrow()
  dialog:label { text = selectedMode == "Hires" and "Requires 320x200 pixels; two colors per 8x8 cell."
      or "Requires 160x200 logical or 320x200 paired pixels; valid shared background." }
  dialog:newrow()
  dialog:label { id = "border_name", text = "Border: 0 black" }
  dialog:newrow()
  local colors = {}
  for _, rgb in ipairs(canonicalC64Palette) do
    colors[#colors + 1] = Color { r = rgb[1], g = rgb[2], b = rgb[3] }
  end
  dialog:shades {
    mode = "pick",
    colors = colors,
    onclick = function(event)
      for index, color in ipairs(colors) do
        if event.color.rgbaPixel == color.rgbaPixel then
          borderIndex = index - 1
          dialog:modify { id = "border_name", text = "Border: " .. borderIndex .. " " .. canonicalC64ColorNames[index] }
          break
        end
      end
    end
  }
  dialog:newrow()
  dialog:file {
    id = "prg_path", save = true,
    filename = defaultExportPath(previewSprite, true),
    filetypes = { "prg" }
  }
  dialog:newrow()
  local canLaunchVICE = app.os and app.os.macos
  local function enablePRGSaving(enabled)
    dialog:modify { id = "save_prg", enabled = enabled }
    if canLaunchVICE then
      dialog:modify { id = "save_launch_prg", enabled = enabled }
    end
  end
  local checking = false
  local function checkOrSave(outputPath, launchAfterSave)
    if checking then return end
    checking = true
    enablePRGSaving(false)
    dialog:modify { id = "check_prg", enabled = false }
    dialog:modify { id = "prg_status", text = "Checking the current frame..." }
    dialog:repaint()
    local report = runPRGExport(outputPath, borderIndex, selectedMode)
    checking = false
    if dialogs.export ~= dialog then return end
    if outputPath and report.can_export and canLaunchVICE and launchAfterSave then
      local launched, failure, missing = launchVICE(outputPath)
      if not launched and missing then
        launched, failure = locateVICE(outputPath)
      end
      if not launched then
        report.reason = "PRG saved; VICE could not be launched."
        if failure then
          app.alert { title = "PRG saved", text = failure, buttons = "OK" }
        end
        outputPath = nil
      end
    end
    if dialogs.export ~= dialog then return end
    if outputPath and report.can_export then
      dialog:close()
    else
      dialog:modify { id = "prg_status", text = report.reason }
      enablePRGSaving(report.can_export)
      dialog:modify { id = "check_prg", enabled = true }
      dialog:repaint()
    end
  end
  local function savePRG(launchAfterSave)
    local outputPath = dialog.data.prg_path
    if not outputPath or outputPath == "" then return end
    if app.fs.fileExtension(outputPath):lower() ~= "prg" then outputPath = outputPath .. ".prg" end
    checkOrSave(outputPath, launchAfterSave)
  end
  dialog:button {
    id = "save_prg", text = "Save as executable PRG", enabled = false,
    onclick = function() savePRG(false) end
  }
  if canLaunchVICE then
    dialog:button {
      id = "save_launch_prg", text = "Save PRG and launch VICE", enabled = false,
      onclick = function() savePRG(true) end
    }
  end
  dialog:newrow()
  dialog:button { id = "check_prg", text = "Check again", enabled = false,
    onclick = function() checkOrSave(nil) end }
  dialog:newrow()
  dialog:label { id = "prg_status", text = "Checking the current frame..." }
  dialog:show { wait = false }
  checkOrSave(nil)
end

-- The CRT options' controls: in the CRT options window, or docked beside the
-- live monitor, narrower and without Forget saved settings, which Document Info
-- keeps.
function live.addCRTOptions(dialog, docked)
  local mame = emulation == "MAME"
  local function slider(id, label, min, max, value, apply)
    dialog:label { text = label, hexpand = false }
    dialog:slider {
      id = id,
      min = min,
      max = max,
      value = value,
      onchange = function()
        apply(dialog.data[id])
        scheduleAdvancedSettingsRefresh()
      end
    }
    dialog:newrow()
  end

  -- Attached widget labels reserve a form column for the entire dialog.
  if mame then
    local labels = {}
    for _, aspect in ipairs(mamePixelAspects) do labels[#labels + 1] = aspect.label end
    dialog:label { text = "Pixel aspect" }
    dialog:newrow()
    dialog:combobox {
      id = "pixel_aspect",
      options = labels,
      option = mamePixelAspectLabel(mameSettings.pixelAspect),
      onchange = function()
        for _, aspect in ipairs(mamePixelAspects) do
          if aspect.label == dialog.data.pixel_aspect then mameSettings.pixelAspect = aspect.name end
        end
        scheduleAdvancedSettingsRefresh()
      end
    }
    dialog:newrow()
    dialog:check {
      id = "curvature",
      text = "Curvature",
      selected = mameSettings.curvature,
      onclick = function()
        mameSettings.curvature = dialog.data.curvature
        scheduleAdvancedSettingsRefresh()
      end
    }
  else
    refreshAdvancedPalette()
    dialog:check {
      id = "true_aspect",
      text = "True Aspect",
      selected = trueAspect,
      onclick = function()
        trueAspect = dialog.data.true_aspect
        scheduleAdvancedSettingsRefresh()
      end
    }
    dialog:newrow()
    dialog:label { text = "VIC-II model" }
    -- One row each, so the descriptions add no width.
    local descriptions = { ["6569R1"] = "6569R1 (first PAL revision)", ["8565"] = "8565 (VICE's default)" }
    for _, model in ipairs(viceModels) do
      dialog:newrow()
      dialog:radio {
        id = "vicii_" .. model:lower(),
        text = docked and model or descriptions[model],
        selected = viceSettings.model == model,
        onclick = function()
          viceSettings.model = model
          -- Keep the pair exclusive however Aseprite groups the radios.
          for _, other in ipairs(viceModels) do
            dialog:modify { id = "vicii_" .. other:lower(), selected = other == model }
          end
          scheduleAdvancedSettingsRefresh()
        end
      }
    end
  end
  dialog:newrow()
  dialog:separator { text = "" }
  dialog:newrow()
  -- Color, Contrast, and Brightness, as the Commodore 1084S prints them: VICE's
  -- in VICE's units, MAME's as percentages of MAME's.
  if mame then
    for _, color in ipairs(mameColors) do
      slider(color.name, color.label, live.percent(color.min), live.percent(color.max),
          live.percent(mameSettings[color.name]), function(value) mameSettings[color.name] = value / 100 end)
    end
  else
    for _, control in ipairs({ { "color", "Color", "saturation" }, { "contrast", "Contrast", "contrast" },
        { "brightness", "Brightness", "brightness" } }) do
      local id, label, name = control[1], control[2], control[3]
      local range = viceRanges[name]
      slider(id, label, range.min, range.max, viceSettings[name], function(value) viceSettings[name] = value end)
    end
    dialog:newrow()
    dialog:label {
      text = "Palette"
    }
    dialog:newrow()
    -- One row of sixteen in the CRT options window; two rows of eight in the
    -- narrow docked panel, so its swatches stay wider than they are tall.
    local rows = docked and 2 or 1
    dialog:canvas {
      width = docked and 96 or 256,
      height = docked and 18 or 20,
      autoscaling = false,
      hexpand = true,
      vexpand = false,
      onpaint = function(event)
        if advancedPaletteImage then
          local context = event.context
          local columns = 16 // rows
          for index = 0, 15 do
            local pixel = advancedPaletteImage:getPixel(index * 16, 0)
            local column, row = index % columns, index // columns
            local left = math.floor(column * context.width / columns)
            local right = math.floor((column + 1) * context.width / columns)
            local top = math.floor(row * context.height / rows)
            local bottom = math.floor((row + 1) * context.height / rows)
            context.color = Color {
              r = app.pixelColor.rgbaR(pixel),
              g = app.pixelColor.rgbaG(pixel),
              b = app.pixelColor.rgbaB(pixel),
              a = 255
            }
            context:fillRect(Rectangle(left, top, right - left, bottom - top))
          end
        end
      end
    }
  end
  dialog:newrow()
  dialog:button {
    text = docked and "Reset calibration" or "Reset calibration to original",
    onclick = function()
      -- Color, Contrast, and Brightness; the VIC-II model and MAME's
      -- geometry stay.
      if mame then
        for _, color in ipairs(mameColors) do mameSettings[color.name] = 1 end
      else
        local defaults = defaultVICESettings()
        for _, name in ipairs({ "saturation", "contrast", "brightness" }) do
          viceSettings[name] = defaults[name]
        end
      end
      live.showCRTOptions(dialog)
      scheduleAdvancedSettingsRefresh()
    end
  }
end

-- The palette strip is in the CRT options window or the docked options.
function live.repaintPalette()
  if dialogs.advancedOptions then dialogs.advancedOptions:repaint() end
  local state = dialogs.previewState
  if dialogs.preview and state and state.dockedOptions and extensionPreferences.dockedCRTOptions then
    dialogs.preview:repaint()
  end
end

function live.percent(value)
  return math.floor(value * 100 + 0.5)
end

-- Shows the document's settings in the CRT options' controls, after a reset or
-- when the live monitor keeps its window for another document.
function live.showCRTOptions(dialog)
  if emulation == "MAME" then
    dialog:modify { id = "pixel_aspect", option = mamePixelAspectLabel(mameSettings.pixelAspect) }
    dialog:modify { id = "curvature", selected = mameSettings.curvature }
    for _, color in ipairs(mameColors) do
      dialog:modify { id = color.name, value = live.percent(mameSettings[color.name]) }
    end
  else
    dialog:modify { id = "true_aspect", selected = trueAspect }
    for _, model in ipairs(viceModels) do
      dialog:modify { id = "vicii_" .. model:lower(), selected = viceSettings.model == model }
    end
    dialog:modify { id = "color", value = viceSettings.saturation }
    dialog:modify { id = "contrast", value = viceSettings.contrast }
    dialog:modify { id = "brightness", value = viceSettings.brightness }
  end
end

-- Shows or hides the CRT options docked beside the live monitor, growing or
-- shrinking its window by their width.
function live.toggleCRTOptions(dialog)
  local shown = not extensionPreferences.dockedCRTOptions
  extensionPreferences.dockedCRTOptions = shown
  if shown and emulation == "VICE" then refreshAdvancedPalette() end
  local bounds, before = dialog.bounds, dialog.sizeHint
  dialog:modify { id = "crt_options", visible = shown }
  local after = dialog.sizeHint
  local height = math.max(after.height, bounds.height + math.min(0, after.height - before.height))
  dialog.bounds = Rectangle(bounds.x, bounds.y, bounds.width + after.width - before.width, height)
end

showAdvancedOptions = function()
  if dialogs.advancedOptions then
    dialogs.advancedOptions:close()
  end

  local dialog = Dialog {
    title = "CRT options",
    onclose = function()
      dialogs.advancedOptions = nil
    end
  }
  live.addCRTOptions(dialog, false)
  dialog:newrow()
  dialog:separator { text = "" }
  dialog:newrow()
  -- The way to choose the emulation, bitmap mode, or palette path again.
  dialog:button {
    text = "Forget saved settings",
    onclick = forgetDocumentSettings
  }

  dialogs.advancedOptions = dialog
  dialog:show { wait = false }
  local bounds = dialog.bounds
  dialog.bounds = Rectangle(bounds.x - math.floor(bounds.width / 2), bounds.y, bounds.width * 2, bounds.height)
  -- Pre-show layout can cache a canvas before its Lua paint callback is active.
  dialog:repaint()
end

local function cursorBrush(brush)
  if not brush then return nil end
  local center = brush.center
  local key = table.concat({ brush.type, brush.size, brush.angle, center.x, center.y }, ":")
  local image = brush.image
  if previewCursorBrush and previewCursorBrush.key == key
      and ((not image and not previewCursorBrush.image)
          or (image and previewCursorBrush.image and image:isEqual(previewCursorBrush.image))) then
    return previewCursorBrush
  end
  previewCursorBrush = {
    key = key, type = brush.type, size = brush.size, angle = brush.angle,
    center = center, image = image
  }
  return previewCursorBrush
end

local brushCursorTools = {
  pencil = true, eraser = true, spray = true, blur = true, jumble = true,
  line = true, curve = true, rectangle = true, filled_rectangle = true,
  ellipse = true, filled_ellipse = true, contour = true, polygon = true
}

local function pointInDialog(point, dialog)
  if not dialog then return false end
  local bounds = dialog.bounds
  return point.x >= bounds.x and point.y >= bounds.y
      and point.x < bounds.x + bounds.width and point.y < bounds.y + bounds.height
end

local function readPreviewCursor()
  local editor = app.editor
  if not previewSprite or app.sprite ~= previewSprite or not editor or editor.sprite ~= previewSprite then
    return nil
  end
  local mouse = editor.mousePos
  if pointInDialog(mouse, dialogs.preview) or pointInDialog(mouse, dialogs.detail)
      or pointInDialog(mouse, dialogs.advancedOptions)
      or pointInDialog(mouse, dialogs.about) or pointInDialog(mouse, dialogs.info)
      or pointInDialog(mouse, dialogs.help) then
    return nil
  end
  local point = editor.spritePos
  if point.x < 0 or point.y < 0 or point.x >= previewSprite.width or point.y >= previewSprite.height then
    return nil
  end
  local color = app.fgColor
  local tool = app.tool
  return {
    x = point.x, y = point.y,
    red = color.red, green = color.green, blue = color.blue,
    brush = tool and brushCursorTools[tool.id] and cursorBrush(app.brush) or nil
  }
end

-- VICE draws a whole number of rows per source row and widens its window to
-- whole pixels, so source coordinates map by the rendered size alone.
local function paintPreviewCursor(context, sourceWidth, sourceHeight, width, height, viewport)
  local cursor = previewCursor
  if not cursor then return end
  local scaleX, scaleY = width / sourceWidth, height / sourceHeight
  local offsetX, offsetY = 0, 0
  local clipBounds = Rectangle(0, 0, width, height)
  if viewport then
    scaleX = scaleX * viewport.scaleX
    scaleY = scaleY * viewport.scaleY
    offsetX = viewport.x - viewport.sourceX * viewport.scaleX
    offsetY = offsetY * viewport.scaleY + viewport.y - viewport.sourceY * viewport.scaleY
    clipBounds = Rectangle(viewport.x, viewport.y, viewport.width, viewport.height)
  end
  local function mappedBounds(x, y, w, h)
    local left = math.floor(x * scaleX + offsetX + 0.5)
    local right = math.floor((x + w) * scaleX + offsetX + 0.5)
    local top = math.floor(y * scaleY + offsetY + 0.5)
    local bottom = math.floor((y + h) * scaleY + offsetY + 0.5)
    return Rectangle(left, top, math.max(1, right - left), math.max(1, bottom - top))
  end
  context:save()
  context:beginPath()
  context:rect(clipBounds)
  context:clip()
  context.color = Color { r = cursor.red, g = cursor.green, b = cursor.blue, a = 255 }
  local brush = cursor.brush
  if brush and brush.image then
    local image = brush.image
    if image.colorMode == ColorMode.INDEXED and previewSprite then
      context.palette = previewSprite.palettes[1]
    end
    context:drawImage(image, image.bounds,
        mappedBounds(cursor.x - brush.center.x, cursor.y - brush.center.y, image.width, image.height))
  elseif brush and brush.size > 1 then
    -- Lua exposes built-in brush geometry, but only image brushes expose pixels.
    local size = brush.size
    local side = brush.type == BrushType.SQUARE and brush.angle ~= 0 and size > 3
        and math.ceil(math.sqrt(2) * size) or size
    local x, y = cursor.x - brush.center.x, cursor.y - brush.center.y
    context:beginPath()
    if brush.type == BrushType.CIRCLE then
      context:oval(mappedBounds(x, y, size, size))
    else
      local cx, cy = x + side / 2, y + side / 2
      local halfHeight = brush.type == BrushType.LINE and 0.5 or size / 2
      local angle = brush.type == BrushType.SQUARE and size <= 2 and 0
          or -brush.angle * math.pi / 180
      local function corner(dx, dy, first)
        local px = (cx + dx * math.cos(angle) - dy * math.sin(angle)) * scaleX + offsetX
        local py = (cy + dx * math.sin(angle) + dy * math.cos(angle)) * scaleY + offsetY
        if first then context:moveTo(px, py) else context:lineTo(px, py) end
      end
      corner(-size / 2, -halfHeight, true)
      corner(size / 2, -halfHeight, false)
      corner(size / 2, halfHeight, false)
      corner(-size / 2, halfHeight, false)
      context:closePath()
    end
    context:fill()
  else
    context:fillRect(mappedBounds(cursor.x, cursor.y, 1, 1))
  end
  context:restore()
end

local function monitorDetail(rendered, paneWidth, paneHeight, sourceWidth, sourceHeight)
  local point = previewLoupePoint or { x = (sourceWidth - 1) / 2, y = (sourceHeight - 1) / 2 }
  local focusX = (point.x + 0.5) * rendered.width / sourceWidth
  local focusY = (point.y + 0.5) * rendered.height / sourceHeight
  local cropWidth = math.min(rendered.width, math.max(1, math.ceil(paneWidth / detailZoom)))
  local cropHeight = math.min(rendered.height, math.max(1, math.ceil(paneHeight / detailZoom)))
  local x = math.max(0, math.min(rendered.width - cropWidth, math.floor(focusX - cropWidth / 2)))
  local y = math.max(0, math.min(rendered.height - cropHeight, math.floor(focusY - cropHeight / 2)))
  return Rectangle(x, y, cropWidth, cropHeight), {
    x = 0, y = 0, width = paneWidth, height = paneHeight,
    sourceX = x, sourceY = y, scaleX = detailZoom, scaleY = detailZoom
  }
end

-- Maps source coordinates to canvas pixels like the brush preview: through CRT
-- geometry, then through the detail viewport when one is given. Returns a
-- function giving a source rectangle's canvas edges, and the area to clip to.
local function previewSourceMapping(preview, viewport)
  local scaleX = preview.rendered.width / preview.sourceWidth
  local scaleY = preview.rendered.height / preview.sourceHeight
  local offsetX, offsetY = 0, 0
  viewport = viewport or {
    x = 0, y = 0, width = preview.rendered.width, height = preview.rendered.height,
    sourceX = 0, sourceY = 0, scaleX = 1, scaleY = 1
  }
  scaleX, scaleY = scaleX * viewport.scaleX, scaleY * viewport.scaleY
  offsetX = viewport.x - viewport.sourceX * viewport.scaleX
  offsetY = offsetY * viewport.scaleY + viewport.y - viewport.sourceY * viewport.scaleY
  local function edges(x, y, right, bottom)
    return math.floor(x * scaleX + offsetX + 0.5), math.floor(y * scaleY + offsetY + 0.5),
        math.floor(right * scaleX + offsetX + 0.5), math.floor(bottom * scaleY + offsetY + 0.5)
  end
  return edges, Rectangle(viewport.x, viewport.y, viewport.width, viewport.height)
end

-- A 1px white outline around the bitmap cell holding the pointer's last
-- position, mapped like the brush preview. MAME's previews have no cells.
local function paintTargetCell(context, preview, viewport)
  local point = previewLoupePoint
  if not cellOutline or not point or not preview.cellWidth then return end
  local cellX = math.floor(point.x / preview.cellWidth) * preview.cellWidth
  local cellY = math.floor(point.y / preview.cellHeight) * preview.cellHeight
  local edges, clip = previewSourceMapping(preview, viewport)
  local left, top, right, bottom = edges(cellX, cellY,
      math.min(cellX + preview.cellWidth, preview.sourceWidth),
      math.min(cellY + preview.cellHeight, preview.sourceHeight))
  local width, height = math.max(1, right - left), math.max(1, bottom - top)
  context:save()
  context:beginPath()
  context:rect(clip)
  context:clip()
  context.color = Color { r = 255, g = 255, b = 255, a = 255 }
  context:fillRect(Rectangle(left, top, width, 1))
  context:fillRect(Rectangle(left, top + height - 1, width, 1))
  context:fillRect(Rectangle(left, top, 1, height))
  context:fillRect(Rectangle(left + width - 1, top, 1, height))
  context:restore()
end

-- Translucent purple fills at the annotation layer's opacity, over
-- the image and under the cell outline and brush preview. Rectangles are in a width x height space,
-- the clash report's or the document's, scaled to source pixels; neighbors
-- share edges after rounding, so nothing is tinted twice.
local function paintCellTint(context, preview, viewport, rects, width, height, opacity)
  local toSourceX, toSourceY = preview.sourceWidth / width, preview.sourceHeight / height
  local edges, clip = previewSourceMapping(preview, viewport)
  context:save()
  context:beginPath()
  context:rect(clip)
  context:clip()
  context.color = Color { r = clashMarkerColor.r, g = clashMarkerColor.g, b = clashMarkerColor.b, a = opacity }
  for _, rect in ipairs(rects) do
    local left, top, right, bottom = edges(rect.x * toSourceX, rect.y * toSourceY,
        (rect.x + rect.width) * toSourceX, (rect.y + rect.height) * toSourceY)
    if right > left and bottom > top then
      context:fillRect(Rectangle(left, top, right - left, bottom - top))
    end
  end
  context:restore()
end

-- The render's clash cells while Clashes is on, and in angelday builds the
-- marked cells while the Untouched cells layer is visible.
local function paintLayerTints(context, preview, viewport)
  local tints = previewLayerTints
  if not tints then return end
  local analysis = preview.clashes
  if clashCheck and analysis and #analysis.clashes > 0 then
    paintCellTint(context, preview, viewport, analysis.clashes, analysis.width, analysis.height,
        tints.clashOpacity)
  end
  local untouched = tints.untouched
  if untouched then
    paintCellTint(context, preview, viewport, untouched.spans, untouched.width, untouched.height,
        untouched.opacity)
  end
end

-- Lua has no window-move events, so docking is a placement: directly below the
-- monitor, kept inside Aseprite's window unless dialogs are separate OS windows.
local function dockDetailDialog()
  if not dialogs.detail or not dialogs.preview then return end
  local monitor, size = dialogs.preview.bounds, dialogs.detail.sizeHint
  local x, y = monitor.x, monitor.y + monitor.height
  local window = app.window
  if window and not app.preferences.experimental.multiple_windows then
    x = math.max(0, math.min(x, window.width - size.width))
    y = math.max(0, math.min(y, window.height - size.height))
  end
  dialogs.detail.bounds = Rectangle(x, y, size.width, size.height)
  dialogs.detailDockedPosition = { x = x, y = y }
end

-- A docked window follows later monitor refreshes until the user moves it.
local function detailIsDocked()
  local bounds = dialogs.detail and dialogs.detail.bounds or dialogs.detailBounds
  return dialogs.detailDockedPosition ~= nil and bounds ~= nil
      and bounds.x == dialogs.detailDockedPosition.x and bounds.y == dialogs.detailDockedPosition.y
end

local function showDetailPreview(dock)
  if not dialogs.detailPreview then return end
  if dialogs.detail then
    if dock then dockDetailDialog() end
    dialogs.detail:repaint()
    return
  end

  local dialog
  dialog = Dialog {
    title = "CRT Monitor - 2x Detail",
    resizeable = false,
    onclose = function()
      if dialogs.detail == dialog then
        dialogs.detailBounds = dialog.bounds
        dialogs.detail = nil
      end
    end
  }
  dialog:canvas {
    width = dialogs.detailPreview.width,
    height = dialogs.detailPreview.height,
    autoscaling = false,
    hexpand = false,
    vexpand = false,
    onpaint = function(event)
      local preview = dialogs.detailPreview
      if not preview then return end
      local crop, viewport = monitorDetail(preview.rendered, preview.width, preview.height,
          preview.sourceWidth, preview.sourceHeight)
      if not preview.crop or crop.x ~= preview.crop.x or crop.y ~= preview.crop.y then
        preview.images = {}
        preview.crop = crop
      end
      -- One enlarged crop per source image, so a flickering laced render
      -- alternates two cached crops instead of resizing on every tick.
      local source = laced.monitorImage(preview.rendered)
      local image = preview.images[source]
      if not image then
        image = Image(source, crop)
        image:resize { width = crop.width * detailZoom, height = crop.height * detailZoom, method = "nearest" }
        preview.images[source] = image
      end
      local context = event.context
      context:save()
      context:beginPath()
      context:rect(Rectangle(0, 0, preview.width, preview.height))
      context:clip()
      context.color = Color { r = 0, g = 0, b = 0, a = 255 }
      context:fillRect(Rectangle(0, 0, preview.width, preview.height))
      context:drawImage(image, 0, 0)
      context:restore()
      paintLayerTints(context, preview, viewport)
      paintTargetCell(context, preview, viewport)
      paintPreviewCursor(context, preview.sourceWidth, preview.sourceHeight,
          preview.rendered.width, preview.rendered.height, viewport)
    end
  }
  dialogs.detail = dialog
  dialog:show { wait = false }
  if dock then
    dockDetailDialog()
  elseif dialogs.detailBounds then
    local sizeHint = dialog.sizeHint
    dialog.bounds = Rectangle(dialogs.detailBounds.x, dialogs.detailBounds.y, sizeHint.width, sizeHint.height)
  end
end

-- The editor can composite reference cels using the sprite's pixel format.
-- RGBA bytes in an Indexed sprite then look like four separate palette indices.
local function clashMarkerPixel(sprite, frameNumber)
  if sprite.colorMode == ColorMode.GRAY then
    return app.pixelColor.graya(255, 255)
  end
  local tint = clashMarkerColor
  if sprite.colorMode ~= ColorMode.INDEXED then
    return app.pixelColor.rgba(tint.r, tint.g, tint.b, 255)
  end
  -- VICE purple has a stable index even as calibration changes its RGB value.
  if sprite == managedPaletteSprite then return 4 end
  -- Walked by count: Aseprite's palette list raises "index out of bounds"
  -- past its end instead of returning nil, so ipairs fails on every document.
  local palettes = sprite.palettes
  local palette = palettes[1]
  for index = 1, #palettes do
    local candidate = palettes[index]
    if candidate.frameNumber > frameNumber then break end
    palette = candidate
  end
  local best, distance = sprite.transparentColor, math.huge
  for index = 0, #palette - 1 do
    local c = palette:getColor(index)
    if index ~= sprite.transparentColor and c.alpha > 0 then
      local score = (c.red - tint.r)^2 + (c.green - tint.g)^2 + (c.blue - tint.b)^2 + (255 - c.alpha)^2
      if score < distance then best, distance = index, score end
    end
  end
  return best
end

local function clashLayerImage(sprite, analysis, frameNumber)
  local image = Image(ImageSpec {
    width = sprite.width, height = sprite.height, colorMode = sprite.colorMode,
    transparentColor = sprite.colorMode == ColorMode.INDEXED and sprite.transparentColor or 0
  })
  image:clear()
  if not analysis or #analysis.clashes == 0 then return image end
  local fill = clashMarkerPixel(sprite, frameNumber)

  local scaleX, scaleY = sprite.width / analysis.width, sprite.height / analysis.height
  for _, cell in ipairs(analysis.clashes) do
    local left, top = math.floor(cell.x * scaleX), math.floor(cell.y * scaleY)
    local right = math.min(sprite.width, math.ceil((cell.x + cell.width) * scaleX)) - 1
    local bottom = math.min(sprite.height, math.ceil((cell.y + cell.height) * scaleY)) - 1
    for y = top, bottom do
      for x = left, right do
        image:drawPixel(x, y, fill)
      end
    end
  end
  return image
end

-- Keep annotations on a locked reference layer, outside the artwork composite.
local function createFixedClashLayer(sprite, previous)
  local existing = {}
  for _, layer in ipairs(sprite.layers) do existing[layer.id] = true end
  app.sprite = sprite
  app.command.NewLayer { name = previous and previous.name or "Color clashes", reference = true, top = true, ask = false }
  local layer
  for _, candidate in ipairs(sprite.layers) do
    if not existing[candidate.id] and candidate.isReference then layer = candidate; break end
  end
  assert(layer, "Could not create an independent Color clashes layer")
  layer.parent = sprite
  layer.stackIndex = #sprite.layers
  layer.properties(extensionPropertyKey, { colorClashes = true, tintOnly = true, tintVersion = 3 })
  layer.opacity = 170
  layer.isVisible = true
  layer.isEditable = false
  if previous then
    local properties = previous.properties(extensionPropertyKey)
    layer.parent = previous.parent
    layer.stackIndex = previous.stackIndex
    layer.isVisible = previous.isVisible
    layer.isEditable = previous.isEditable
    layer.blendMode = previous.blendMode
    layer.color = previous.color
    layer.data = previous.data
    -- Preserve custom opacity; only known old defaults become the stronger tint.
    local oldDefault = (properties.tintOnly ~= true and previous.opacity == 255)
        or (properties.tintVersion == 2 and previous.opacity == 128)
        or (properties.tintVersion ~= 2 and previous.opacity == 85)
    layer.opacity = oldDefault and 170 or previous.opacity
    for _, oldCel in ipairs(previous.cels) do
      local image = clashLayerImage(sprite)
      local fill = clashMarkerPixel(sprite, oldCel.frame.frameNumber)
      local pixels, bounds = oldCel.image, oldCel.bounds
      if pixels.width ~= bounds.width or pixels.height ~= bounds.height then
        pixels = Image(pixels)
        pixels:resize { width = bounds.width, height = bounds.height, method = "nearest" }
      end
      local transparent = pixels.spec.transparentColor
      for pixel in pixels:pixels() do
        local value = pixel()
        local opaque
        if pixels.colorMode == ColorMode.INDEXED then
          opaque = value ~= transparent
        elseif pixels.colorMode == ColorMode.GRAY then
          opaque = app.pixelColor.grayaA(value) > 0
        else
          opaque = app.pixelColor.rgbaA(value) > 0
        end
        local x, y = bounds.x + pixel.x, bounds.y + pixel.y
        if opaque and x >= 0 and y >= 0 and x < sprite.width and y < sprite.height then
          image:drawPixel(x, y, fill)
        end
      end
      local cel = sprite:newCel(layer, oldCel.frame.frameNumber, image, Point(0, 0))
      cel.opacity = oldCel.opacity
      cel.zIndex = oldCel.zIndex
    end
    sprite:deleteLayer(previous)
  else
    for _, frame in ipairs(sprite.frames) do
      sprite:newCel(layer, frame.frameNumber, clashLayerImage(sprite), Point(0, 0))
    end
  end
  return layer
end

local function updateClashLayer(sprite, frameNumber, analysis)
  if not sprite or not frameNumber then return end
  local layer = findClashLayer(sprite.layers)
  if not layer and not analysis then return end
  local tintProperties = layer and layer.properties(extensionPropertyKey)
  local needsTint = layer and (tintProperties.tintOnly ~= true or tintProperties.tintVersion ~= 3)
  local needsReference = layer and not layer.isReference
  -- Upgrade all frames of older RGBA annotations together, including hidden ones.
  if layer and not needsReference then
    for _, saved in ipairs(layer.cels) do
      if saved.image.colorMode ~= sprite.colorMode then
        needsReference = true
        break
      end
    end
  end
  local image = clashLayerImage(sprite, analysis, frameNumber)
  local cel = layer and layer:cel(frameNumber)
  local linked = false
  if cel then
    for _, other in ipairs(layer.cels) do
      if other.frame.frameNumber ~= frameNumber and other.image.id == cel.image.id then linked = true; break end
    end
  end
  local needsCel = not cel or linked or cel.image.width ~= image.width or cel.image.height ~= image.height
      or cel.image.colorMode ~= image.colorMode or cel.position.x ~= 0 or cel.position.y ~= 0
  -- Recreating an undone layer/cel would discard the artwork's redo branch.
  -- Refresh existing pixels, but defer structural repairs until a direct edit.
  if (not layer or needsReference or needsCel or needsTint) and not clashLayerStructureAllowed then
    if cel then
      local blank = Image(cel.image.spec)
      blank:clear()
      cel.image.bytes = blank.bytes
      app.refresh()
    end
    return
  end
  local previousSprite, previousLayer, previousFrame = app.sprite, app.layer, app.frame
  updatingClashLayer = true
  local ok, failure = pcall(function()
    app.sprite = sprite
    if not layer or needsReference then
      app.transaction("Use Independent Color Clashes Layer", function()
        local previous = layer
        layer = createFixedClashLayer(sprite, previous)
        cel = layer:cel(frameNumber)
        if not cel then cel = sprite:newCel(layer, frameNumber, image, Point(0, 0)) end
        if previous and previousLayer == previous then previousLayer = layer end
      end)
    elseif needsCel then
      app.transaction("Prepare Color Clashes Frame", function()
        cel = sprite:newCel(layer, frameNumber, image, Point(0, 0))
      end)
    end
    if needsTint and not needsReference then
      app.transaction("Use Color Clashes Tint", function()
        local oldDefault = (tintProperties.tintOnly ~= true and layer.opacity == 255)
            or (tintProperties.tintVersion == 2 and layer.opacity == 128)
            or (tintProperties.tintVersion ~= 2 and layer.opacity == 85)
        if oldDefault then layer.opacity = 170 end
        layer.properties(extensionPropertyKey, { colorClashes = true, tintOnly = true, tintVersion = 3 })
        -- Recolor every saved frame without adding undo steps or changing shape.
        for _, oldCel in ipairs(layer.cels) do
          if oldCel.image.colorMode == ColorMode.RGB then
            local recolored = Image(oldCel.image)
            for pixel in recolored:pixels() do
              if app.pixelColor.rgbaA(pixel()) > 0 then
                pixel(app.pixelColor.rgba(clashMarkerColor.r, clashMarkerColor.g, clashMarkerColor.b, 255))
              end
            end
            oldCel.image.bytes = recolored.bytes
          end
        end
      end)
    end
    if not cel.image:isEqual(image) then
      -- This is derived data. A raw pixel update preserves artwork undo/redo;
      -- assigning cel.image or drawImage would insert an extra undo operation.
      cel.image.bytes = image.bytes
      app.refresh()
    end
  end)
  if previousSprite then
    app.sprite = previousSprite
    app.layer = previousLayer
    app.frame = previousFrame
  end
  updatingClashLayer = false
  if not ok then error(failure) end
end

-- Cells span 1/40 of the width and 1/25 of the height: logical 4x8 Multicolor
-- cells at 160 pixels wide, 8x8 cells at 320. Destinations are the SWITCH
-- layers in stacking order, compared whether visible or not. The lowest is the
-- base and must match the source color for color. Any pixel on a SWITCH layer
-- above it touches the cell whatever its color, so a same-colored dot there
-- marks a reviewed cell as done. The report reuses the clash report shape so
-- clashLayerImage can paint it.
local function untouchedCellsReport(sprite, frameNumber, source, destinations)
  if sprite.width % 40 ~= 0 or sprite.height % 25 ~= 0 then return nil end
  local palette = sprite.palettes[1]
  local function celPixels(layer)
    local cel = layer:cel(frameNumber)
    if not cel then return nil end
    local image, bounds = cel.image, cel.bounds
    if image.width ~= bounds.width or image.height ~= bounds.height then
      image = Image(image)
      image:resize { width = bounds.width, height = bounds.height, method = "nearest" }
    end
    return { image = image, x = bounds.x, y = bounds.y, layer = layer }
  end
  -- Resolved colors let an RGBA reference cel match indexed artwork.
  local function color(pixels, x, y)
    if not pixels then return 0 end
    local image, px, py = pixels.image, x - pixels.x, y - pixels.y
    if px < 0 or py < 0 or px >= image.width or py >= image.height then return 0 end
    local red, green, blue, alpha = sourcePixelColor(image, image:getPixel(px, py), palette, sprite, pixels.layer)
    if not red then return nil end
    if alpha == 0 then return 0 end
    return app.pixelColor.rgba(red, green, blue, alpha)
  end

  local sourcePixels = celPixels(source)
  if not sourcePixels then return nil end
  local basePixels = celPixels(destinations[1])
  local overlayPixels = {}
  for index = 2, #destinations do
    local pixels = celPixels(destinations[index])
    if pixels then table.insert(overlayPixels, pixels) end
  end
  local function touched(x, y)
    if color(sourcePixels, x, y) ~= color(basePixels, x, y) then return true end
    for _, pixels in ipairs(overlayPixels) do
      if color(pixels, x, y) ~= 0 then return true end
    end
    return false
  end

  local cellWidth, cellHeight = math.floor(sprite.width / 40), math.floor(sprite.height / 25)
  local report = { width = sprite.width, height = sprite.height, clashes = {} }
  for top = 0, sprite.height - cellHeight, cellHeight do
    for left = 0, sprite.width - cellWidth, cellWidth do
      local untouched = true
      for y = top, top + cellHeight - 1 do
        for x = left, left + cellWidth - 1 do
          if touched(x, y) then untouched = false; break end
        end
        if not untouched then break end
      end
      if untouched then
        report.clashes[#report.clashes + 1] = { x = left, y = top, width = cellWidth, height = cellHeight }
      end
    end
  end
  return report
end

local function createUntouchedCellsLayer(sprite)
  local existing = {}
  for _, layer in ipairs(sprite.layers) do existing[layer.id] = true end
  app.command.NewLayer { name = "Untouched cells", reference = true, top = true, ask = false }
  local layer
  for _, candidate in ipairs(sprite.layers) do
    if not existing[candidate.id] and candidate.isReference then layer = candidate; break end
  end
  assert(layer, "Could not create an Untouched cells layer")
  layer.parent = sprite
  layer.stackIndex = #sprite.layers
  layer.properties(extensionPropertyKey, { untouchedCells = true })
  layer.opacity = 170
  layer.isEditable = false
  return layer
end

-- Both preview windows tint cells as the editor shows the annotation layers,
-- each at its layer's opacity: clash cells whenever Clashes is on, even with
-- the Color clashes layer hidden, and in angelday builds marked cells while
-- the Untouched cells layer is visible. Runs after a render, a marks update,
-- or a layer visibility or opacity change, and repaints both windows only when
-- the tints change.
local function updateLayerTints()
  local sprite, tints = previewSprite, nil
  if sprite then
    -- Before the layer exists, its starting opacity.
    local clashLayer = findClashLayer(sprite.layers)
    local clashOpacity = clashLayer and clashLayer.opacity or 170
    local untouched = nil
    local marks = untouchedCellsMarks
    if angeldayFeatures and marks and marks.sprite == sprite and #marks.spans > 0 then
      local layer = findLayer(sprite.layers, isUntouchedCellsLayer)
      if layer and layer.isVisible then
        untouched = { spans = marks.spans, width = marks.width, height = marks.height, opacity = layer.opacity }
      end
    end
    tints = { clashOpacity = clashOpacity, untouched = untouched,
      key = string.format("%d|%s|%s", clashOpacity, tostring(untouched and untouched.opacity),
          tostring(untouched and untouched.spans)) }
  end
  local previousKey = previewLayerTints and previewLayerTints.key
  previewLayerTints = tints
  if (tints and tints.key) ~= previousKey then
    if dialogs.preview then dialogs.preview:repaint() end
    if dialogs.detail then dialogs.detail:repaint() end
  end
end

-- Same raster, tint, and undo rules as the Color clashes layer: only creating
-- the layer or a missing cel is a transaction, and never during undo/redo.
-- pixelsOnly also defers those, for updates that must not touch the active
-- site: a site change retargets an open Layer Properties window.
local function updateUntouchedCellsLayer(sprite, frameNumber, pixelsOnly)
  if not angeldayFeatures or emulation == "MAME" or not sprite or not frameNumber then return end
  local layer = findLayer(sprite.layers, isUntouchedCellsLayer)
  local source = findLayer(sprite.layers, isUntouchedCellsSource)
  local destinations = findLayers(sprite.layers, isUntouchedCellsDestination)
  local report = source and #destinations > 0
      and untouchedCellsReport(sprite, frameNumber, source, destinations) or nil
  -- Cells arrive row by row, so neighbors in a row merge into one span.
  local spans = {}
  for _, cell in ipairs(report and report.clashes or {}) do
    local last = spans[#spans]
    if last and last.y == cell.y and last.x + last.width == cell.x then
      last.width = last.width + cell.width
    else
      spans[#spans + 1] = { x = cell.x, y = cell.y, width = cell.width, height = cell.height }
    end
  end
  untouchedCellsMarks = { sprite = sprite, spans = spans, width = sprite.width, height = sprite.height }
  if not layer and not report then return end
  local image = clashLayerImage(sprite, report, frameNumber)
  local cel = layer and layer:cel(frameNumber)
  local needsCel = not cel or cel.image.width ~= image.width or cel.image.height ~= image.height
      or cel.image.colorMode ~= image.colorMode or cel.position.x ~= 0 or cel.position.y ~= 0
  if needsCel and (pixelsOnly or not clashLayerStructureAllowed) then return end
  if not needsCel and cel.image:isEqual(image) then return end
  local previousSprite, previousLayer, previousFrame = app.sprite, app.layer, app.frame
  updatingClashLayer = true
  local ok, failure = pcall(function()
    if needsCel then
      app.sprite = sprite
      app.transaction("Mark Untouched Cells", function()
        layer = layer or createUntouchedCellsLayer(sprite)
        sprite:newCel(layer, frameNumber, image, Point(0, 0))
      end)
    else
      cel.image.bytes = image.bytes
    end
    app.refresh()
  end)
  if needsCel and previousSprite then
    app.sprite = previousSprite
    app.layer = previousLayer
    app.frame = previousFrame
  end
  updatingClashLayer = false
  if not ok then error(failure) end
end

-- Explicit toggles control the editor layer. Ordinary refreshes respect its eye.
local function setClashChecking(enabled, layer)
  clashCheck = enabled
  if layer and layer.isVisible ~= enabled then layer.isVisible = enabled end
  saveDocumentProfile(previewSprite)
  updateLayerTints()
  if previewRefreshTimer.isRunning then previewRefreshTimer:stop() end
  if activeFrameRefresh then activeFrameRefresh() end
  app.refresh()
end

local function refreshPreviewInfo()
  if not dialogs.info or not dialogs.previewInfo then return end
  -- An empty row, such as MAME's laced row, is hidden; the summary refit
  -- below resizes the window to match.
  for index, text in ipairs(dialogs.previewInfo) do
    dialogs.info:modify { id = "info_" .. index, text = text, visible = text ~= "" }
  end
  refreshDocumentProfileSummary()
end

local function showMonitorHelp()
  if dialogs.help then return end
  local dialog = Dialog {
    title = "Help and keyboard shortcuts",
    onclose = function() dialogs.help = nil end
  }
  local function row(name, description)
    dialog:label { label = name, text = description }
    dialog:newrow()
  end

  local mame = emulation == "MAME"
  local liveMonitor = dialogs.previewState and dialogs.previewState.live
  if liveMonitor then
    row("Default zoom", "Show the whole 2x render. Zoom and drag as in Aseprite's Preview.")
    row("Center", "Follow the editor's view, as the Preview's Center does. Dragging turns it off.")
  else
    row("2x / 3x", "Set the render and PNG size.")
    row("Default zoom", "Return the preview to 100%. Pinch or use the wheel to zoom, and drag to pan.")
    row("2x detail", "Zoom in around the pointer.")
  end
  row("CRT options", (liveMonitor and "Show or hide controls for " or "Adjust ")
      .. (mame and "color, pixel aspect and curvature." or "color, aspect and the VIC-II model."))
  row("Refresh", "Update the preview when Auto-refresh is off.")
  if not mame and laced.intent then
    row("Flicker", "Alternate the laced phases, or show them blended.")
  elseif not mame then
    row("Clashes", "Mark invalid cells on the Color clashes layer.")
  end

  dialog:separator { text = "Default keyboard shortcuts" }
  dialog:newrow()
  row("Ctrl+Shift+M", "Open CRT Monitor for the active document.")
  if not mame then
    if not laced.intent then
      row("6", "Toggle checks once the layer exists.")
    end
    if angeldayFeatures then
      row("7", "Show or hide the Untouched cells layer.")
    end
  end
  if angeldayFeatures then
    row("8", "Toggle all layers with SWITCH in the name.")
  end
  dialog:separator { text = "" }
  dialog:newrow()
  dialog:label { text = "Change shortcuts in Edit → Keyboard Shortcuts." }

  dialogs.help = dialog
  dialog:show { wait = false }
end

local function showPreviewInfo()
  if not dialogs.previewInfo then return end
  if dialogs.info then
    refreshPreviewInfo()
    return
  end

  local dialog
  dialog = Dialog {
    title = "CRT Monitor - Document Info",
    onclose = function()
      if dialogs.info == dialog then
        if dialogs.help then dialogs.help:close() end
        dialogs.infoBounds = dialog.bounds
        dialogs.info = nil
      end
    end
  }
  for index, text in ipairs(dialogs.previewInfo) do
    dialog:label { id = "info_" .. index, text = text, visible = text ~= "" }
    dialog:newrow()
  end
  dialog:newrow()
  dialog:separator {
    text = ""
  }
  dialog:newrow()
  dialog:label {
    id = "profile_status",
    text = "Document settings: None"
  }
  dialog:newrow()
  dialog:label {
    id = "profile_contents",
    text = "Stores: palette mode, calibration, VIC-II model,"
  }
  dialog:newrow()
  dialog:label {
    id = "profile_geometry",
    text = "scale/pixels, auto-refresh, clash mode and checking, cell outline."
  }
  dialog:newrow()
  dialog:button {
    id = "forget_settings",
    text = "Forget saved settings",
    onclick = forgetDocumentSettings
  }

  dialog:newrow()
  dialog:button {
    text = "Help and keyboard shortcuts",
    onclick = showMonitorHelp
  }
  dialog:newrow()
  dialog:button {
    text = "Close",
    onclick = function()
      dialog:close()
    end
  }
  dialogs.info = dialog
  dialog:show { wait = false }
  refreshPreviewInfo()
  if dialogs.infoBounds then
    local sizeHint = dialog.sizeHint
    dialog.bounds = Rectangle(dialogs.infoBounds.x, dialogs.infoBounds.y, sizeHint.width, sizeHint.height)
  end
end

-- Canvas sizes the mode's cell grid fits. On any other size the checker would
-- mark the wrong cells, so clash checks are skipped and Document Info names the
-- size.
local function bitmapCanvasMismatch(mode, width, height)
  if height == 200 and (width == 320 or (mode == "Multicolor" and width == 160)) then return nil end
  return string.format("canvas %dx%d (needs %s)", width, height,
      mode == "Hires" and "320x200" or "160x200 or 320x200")
end

showRenderedImage = function(sourceDescription, inputWidth, inputHeight, rendered, onRefresh, usedTwoToOnePixels, unprocessed, clashes, lacedPhases)
  local sprite = previewSprite or app.sprite
  -- MAME's monitor drops everything about C64 bitmaps: the background,
  -- clashes, 2:1 pixels, and cells.
  local mame = emulation == "MAME"
  -- Laced pictures: the rendered phases, rendered being the first.
  -- A laced intent's monitor trades Clashes and Cell outline for Flicker.
  laced.preview = lacedPhases and { phases = lacedPhases } or nil
  laced.phaseIndex = 1
  local lacedControls = laced.intent and not mame
  local canvasMismatch = not mame and bitmapCanvasMismatch(bitmapMode,
      inputWidth // (usedTwoToOnePixels and 2 or 1), inputHeight)
  if mame or bitmapMode == "Hires" then
    detectedBackground = nil
  elseif clashes then
    detectedBackground = { sprite = sprite, index = clashes.background_index }
  elseif unprocessed or canvasMismatch or (detectedBackground and detectedBackground.sprite ~= sprite) then
    detectedBackground = nil
  end
  local backgroundIndex = detectedBackground and detectedBackground.index
  -- The background comes from the clash check, so with Clashes off say how to
  -- get one, unless the picture or its canvas rules the check out anyway.
  local missingBackground = "Unavailable"
  if not clashCheck and not unprocessed and not canvasMismatch then
    missingBackground = "Turn on Clashes to detect"
  end
  local hires = not mame and bitmapMode == "Hires"
  local renderDescription = trueAspect and "True aspect" or "Square pixels"
  if mame then
    renderDescription = "Pixel aspect: " .. mamePixelAspectLabel(mameSettings.pixelAspect)
        .. (mameSettings.curvature and "" or ", curvature off")
  elseif usedTwoToOnePixels then
    renderDescription = renderDescription .. ", 2:1 pixels"
  end
  -- Every VICE document states whether it is laced; MAME's row stays hidden.
  local function describeLaced()
    if mame then return "" end
    if not laced.intent then return "Laced picture: No" end
    return laced.flicker and "Laced picture: Yes, flickering" or "Laced picture: Yes, blended"
  end
  -- unprocessed is false for a CRT render, otherwise true or a reason string.
  local processingDescription = "CRT processing: On"
  if unprocessed then
    processingDescription = "CRT processing: Off"
        .. (type(unprocessed) == "string" and ", " .. unprocessed or "")
  end
  dialogs.previewInfo = {
    (sourceDescription:gsub("^Active frame ", "Frame ")),
    string.format("%dx%d -> %dx%d", inputWidth, inputHeight, rendered.width, rendered.height),
    live.current and string.format("%dx render, zoomable", live.scale)
        or string.format("%dx detail, %dx render", detailZoom, presentationScale),
    renderDescription,
    describeLaced(),
    mame and "Emulation: MAME, CRT-Geom Deluxe"
        or lacedControls and "Bitmap checks: off for laced pictures"
        or "Bitmap checks: " .. bitmapMode .. (canvasMismatch and ", off, " .. canvasMismatch or ""),
    processingDescription
  }
  refreshPreviewInfo()
  if onRefresh and not mame then
    local frameNumber = previewFrameNumber or (app.frame and app.frame.frameNumber)
    updateClashLayer(sprite, frameNumber, clashes)
    updateUntouchedCellsLayer(sprite, frameNumber)
  end
  local previousBounds = nil
  -- A live monitor shows the native view instead of a canvas, and zooms
  -- instead of a 2x Detail window.
  local liveView = live.current ~= nil
  local openDetail = dialogs.detail ~= nil and not liveView
  if liveView and dialogs.detail then dialogs.detail:close() end
  local previewWidth, previewHeight = previewSize(rendered)
  -- The controls differ by bitmap mode, and MAME's by emulation.
  local layoutMode = (mame and "MAME" or lacedControls and "Laced" or bitmapMode) .. (liveView and ", live" or "")
  local previewLayoutChanged = displayedPreviewWidth ~= nil
      and (displayedPreviewWidth ~= previewWidth or displayedPreviewHeight ~= previewHeight
          or displayedBitmapMode ~= layoutMode)
  -- A live monitor keeps its window while the layout stays, so its view keeps
  -- its zoom and position as the document changes.
  local state = dialogs.previewState
  local reuse = liveView and dialogs.preview ~= nil and state ~= nil and state.live and not previewLayoutChanged
      and (onRefresh ~= nil) == (state.onRefresh ~= nil)
  local zoom = not liveView and dialogs.preview and state and state.sprite == sprite
      and not previewLayoutChanged and state.zoom or nil
  if dialogs.preview and not reuse then
    previousBounds = dialogs.preview.bounds
    previewDialogsBeingReplaced[dialogs.preview] = true
    dialogs.preview:close()
  end

  local sourceWidth = inputWidth / (usedTwoToOnePixels and 2 or 1)
  local detailWidth = math.min(360, rendered.width * detailZoom)
  local detailHeight = math.min(240, rendered.height * detailZoom)
  if dialogs.detail and (dialogs.detailPreview.width ~= detailWidth or dialogs.detailPreview.height ~= detailHeight) then
    dialogs.detail:close()
  end
  -- Source-pixel cells as the clash checker reads them: 4x8 for logical
  -- Multicolor pixels, 8x8 for Hires and paired Multicolor pixels.
  local ratio = sprite and sprite.pixelRatio
  local logicalPixels = usedTwoToOnePixels or sourceWidth == 160 or (ratio and ratio.width == 2 * ratio.height)
  dialogs.detailPreview = {
    rendered = rendered, width = detailWidth, height = detailHeight,
    sourceWidth = sourceWidth, sourceHeight = inputHeight,
    unprocessed = unprocessed, clashes = clashes,
    cellWidth = not mame and ((not hires and logicalPixels) and 4 or 8) or nil, cellHeight = 8
  }
  local cellGeometry = dialogs.detailPreview
  -- What the window's callbacks read, so a live monitor can update in place.
  if not reuse then
    state = { live = liveView, sprite = sprite, zoom = zoom }
    dialogs.previewState = state
  end
  state.rendered, state.cellGeometry, state.onRefresh = rendered, cellGeometry, onRefresh
  state.sourceWidth, state.sourceHeight, state.unprocessed = sourceWidth, inputHeight, unprocessed
  state.backgroundIndex, state.missingBackground = backgroundIndex, missingBackground
  state.sourceImage = liveView and live.current.sourceImage or nil

  local dialog
  if reuse then
    dialog = dialogs.preview
    dialog:crtmonitor(live.viewOptions(previewWidth, previewHeight, true))
    local data = dialog.data
    for id, selected in pairs { auto_refresh = autoRefresh, clash_check = clashCheck,
        cell_outline = cellOutline } do
      if data[id] ~= nil and data[id] ~= selected then dialog:modify { id = id, selected = selected } end
    end
    if state.dockedOptions then live.showCRTOptions(dialog) end
    dialog:repaint()
  else
    local zoomLabel = liveView and onRefresh and CRTMonitor.zoomLabel == true and "zoom_level" or nil
    local addZoomControls
    dialog = Dialog {
      -- The live view, in an Aseprite with the native integration.
      title = (liveView and "CRT Monitor Native v" or "CRT Monitor v") .. extensionVersion
          .. (angeldayFeatures and " angelday" or ""),
      resizeable = true,
      -- Updating the stock zoom readout keeps a manually resized window in place.
      autofit = not liveView and 0 or nil,
      onclose = function()
        local wasReplaced = previewDialogsBeingReplaced[dialog]
        previewDialogsBeingReplaced[dialog] = nil
        if dialogs.preview == dialog then
          dialogs.preview = nil
        end
        if not wasReplaced and stopPreviewTracking then
          displayedPreviewWidth = nil
          displayedPreviewHeight = nil
          displayedBitmapMode = nil
          if dialogs.advancedOptions then
            dialogs.advancedOptions:close()
          end
          stopPreviewTracking()
        end
      end
    }

    if liveView then
      -- The marks over the view's visible part, in its zoom: the viewport maps
      -- rendered pixels to the context, as the 2x detail window's does. The
      -- view composites Aseprite's own brush preview before the CRT, so the
      -- brush needs no mark here.
      local options = live.viewOptions(previewWidth, previewHeight, true, function(event)
        local context, viewport, geometry = event.context, event.viewport, state.cellGeometry
        paintLayerTints(context, geometry, viewport)
        paintTargetCell(context, geometry, viewport)
      end)
      local spriteId = live.current.sprite.id
      options.center = not live.centerOff[spriteId]
      options.oncenter = function(event)
        live.centerOff[spriteId] = not event.center or nil
        dialog:modify { id = "center", selected = event.center }
      end
      options.zoomLabel = zoomLabel
      dialog:crtmonitor(options)
      -- CRT options docked beside the view; an open CRT options window gives
      -- way to them.
      if dialogs.advancedOptions then
        dialogs.advancedOptions:close()
        extensionPreferences.dockedCRTOptions = true
      end
      dialog:column { id = "crt_options", visible = extensionPreferences.dockedCRTOptions == true }
      live.addCRTOptions(dialog, true)
      dialog:endcolumn()
      state.dockedOptions = true
    else
      addZoomControls = dialogs.addPreviewCanvas(dialog, state, previewWidth, previewHeight)
    end

    -- A laced intent has no bitmap checks, so no detected background either.
    if not hires and not mame and not lacedControls then
      dialog:newrow()
      dialog:canvas {
        id = "detected_background",
        -- Room for "Detected BG $D021 Turn on Clashes to detect".
        width = 250,
        height = 14,
        autoscaling = true,
        hexpand = false,
        vexpand = false,
        onpaint = function(event)
          local context = event.context
          local theme = context.theme.color
          context.color = theme.window_face
          context:fillRect(Rectangle(0, 0, context.width, context.height))
          context.color = theme.text
          local prefix = "Detected BG $D021"
          context:fillText(prefix, 0, 2)
          local left = context:measureText(prefix).width + 6
          local index = state.backgroundIndex
          local rgb = index and canonicalC64Palette[index + 1]
          if rgb then
            context:fillRect(Rectangle(left, 1, 14, 12))
            context.color = Color { r = rgb[1], g = rgb[2], b = rgb[3], a = 255 }
            context:fillRect(Rectangle(left + 1, 2, 12, 10))
            context.color = theme.text
            context:fillText(string.format("%d %s", index, canonicalC64ColorNames[index + 1]), left + 20, 2)
          else
            context.color = theme.disabled
            context:fillText(state.missingBackground, left, 2)
          end
        end
      }
    end

    dialog:newrow()
    if addZoomControls then
      addZoomControls()
      dialog:newrow()
    end
    if onRefresh then
      local function refreshRenderedPreview()
        onRefresh()
      end

      if liveView then
        dialog:button {
          text = "Default zoom",
          hexpand = false,
          onclick = function()
            local options = live.viewOptions(state.rendered.width, state.rendered.height, false)
            options.resetZoom = true
            dialog:crtmonitor(options)
          end
        }
        if zoomLabel then
          dialog:samerow():label { id = zoomLabel, text = "100%", hexpand = false }
        end
      else
        dialog:button {
          text = "2x",
          hexpand = false,
          onclick = function()
            presentationScale = 2
            saveDocumentProfile(previewSprite)
            refreshRenderedPreview()
          end
        }
        dialog:button {
          text = "3x",
          hexpand = false,
          onclick = function()
            presentationScale = 3
            saveDocumentProfile(previewSprite)
            refreshRenderedPreview()
          end
        }
        dialog:button {
          text = "2x detail",
          hexpand = false,
          onclick = function() showDetailPreview(true) end
        }
      end
      dialog:newrow()
      dialog:button {
        text = "CRT options",
        onclick = liveView and function() live.toggleCRTOptions(dialog) end or showAdvancedOptions
      }
      dialog:button {
        text = "About",
        onclick = showAboutDialog
      }
      dialog:button {
        text = "Export",
        onclick = function()
          -- A laced render saves its blend, as C64 Graphics Explorer's PNG still does.
          -- A live CRT render saves the helper's render of the same source, a
          -- laced picture's blend included.
          local exported = laced.preview and laced.blend(laced.preview) or state.rendered
          if state.live and not state.unprocessed then
            exported = live.helperRender(state.sourceImage)
            if not exported then return end
          end
          showExportDialog(exported)
        end
      }
      dialog:newrow()
      dialog:separator {
        text = ""
      }
      dialog:newrow()
      dialog:check {
        id = "auto_refresh",
        text = "Auto-refresh",
        selected = autoRefresh,
        hexpand = false,
        onclick = function()
          autoRefresh = dialog.data.auto_refresh
          if not autoRefresh and previewRefreshTimer.isRunning then
            previewRefreshTimer:stop()
          end
          -- The live view follows strokes only with Auto-refresh.
          if state.live and live.current then
            dialog:crtmonitor(live.viewOptions(state.rendered.width, state.rendered.height, false))
          end
          saveDocumentProfile(previewSprite)
        end
      }
      if liveView then
        -- The Preview window's Center button.
        local spriteId = live.current.sprite.id
        dialog:check {
          id = "center",
          text = "Center",
          selected = not live.centerOff[spriteId],
          hexpand = false,
          onclick = function()
            local center = dialog.data.center
            live.centerOff[spriteId] = not center or nil
            local options = live.viewOptions(state.rendered.width, state.rendered.height, false)
            options.center = center
            dialog:crtmonitor(options)
          end
        }
      end
      if lacedControls then
        dialog:check {
          id = "laced_flicker",
          text = "Flicker",
          selected = laced.flicker,
          hexpand = false,
          onclick = function()
            laced.flicker = dialog.data.laced_flicker
            laced.phaseIndex = 1
            saveDocumentProfile(previewSprite)
            -- The live view keeps both phases and switches without a render.
            live.retune()
            if laced.preview and laced.flicker then
              if not laced.timer.isRunning then laced.timer:start() end
            elseif laced.timer.isRunning then
              laced.timer:stop()
            end
            if dialogs.previewInfo then
              dialogs.previewInfo[5] = describeLaced()
              refreshPreviewInfo()
            end
            dialog:repaint()
            if dialogs.detail then dialogs.detail:repaint() end
          end
        }
      end
      if not mame and not lacedControls then
        dialog:check {
          id = "clash_check",
          text = "Clashes",
          selected = clashCheck,
          hexpand = false,
          onclick = function()
            setClashChecking(dialog.data.clash_check, findClashLayer(previewSprite.layers))
          end
        }
      end
      if not mame and not lacedControls then
        dialog:check {
          id = "cell_outline",
          text = "Cell outline",
          selected = cellOutline,
          hexpand = false,
          onclick = function()
            cellOutline = dialog.data.cell_outline
            saveDocumentProfile(previewSprite)
            -- An overlay on cached pixels: repaint without rendering again.
            dialog:repaint()
            if dialogs.detail then dialogs.detail:repaint() end
          end
        }
      end
      dialog:newrow()
      dialog:button {
        text = "Document Info",
        onclick = showPreviewInfo
      }
      dialog:button {
        text = "Refresh",
        onclick = onRefresh
      }
    else
      dialog:button {
        text = "Document Info",
        onclick = showPreviewInfo
      }
      dialog:button {
        text = "2x detail",
        onclick = function() showDetailPreview(true) end
      }
    end

    dialogs.preview = dialog
    dialog:show { wait = false }
    if previousBounds then
      if previewLayoutChanged then
        local sizeHint = dialog.sizeHint
        dialog.bounds = Rectangle(previousBounds.x, previousBounds.y, sizeHint.width, sizeHint.height)
      else
        dialog.bounds = previousBounds
      end
    end
  end
  displayedPreviewWidth = previewWidth
  displayedPreviewHeight = previewHeight
  displayedBitmapMode = layoutMode
  if openDetail then
    showDetailPreview(detailIsDocked())
  end
  if onRefresh then
    activeFrameRefresh = onRefresh
    startPreviewTracking()
    if not previewCursorTimer.isRunning then
      previewCursorTimer:start()
    end
  end
  -- After tracking starts: the first render precedes previewSprite.
  updateLayerTints()
  if laced.preview and laced.flicker then
    if not laced.timer.isRunning then laced.timer:start() end
  elseif laced.timer.isRunning then
    laced.timer:stop()
  end
end

-- The stock preview uses the same zoom steps as the native view. Its canvas
-- draws the cached render at a different size without changing the image.
function dialogs.addPreviewCanvas(dialog, state, width, height)
  local steps = { 1, 1.25, 1.5, 1.75, 2, 3, 4, 5, 6, 8, 12, 16, 24, 32 }
  local image = state.rendered
  local zoom = state.zoom or { step = 1, pinchScale = 1, x = image.width / 2, y = image.height / 2 }
  state.zoom = zoom
  local viewWidth, viewHeight = width, height
  local dragX, dragY
  -- Older Aseprite dialogs can show the readout in the reset button itself.
  local separateZoomLabel = type(dialog.samerow) == "function"

  local function zoomText()
    local percent = string.format("%d%%", steps[zoom.step] * 100)
    return separateZoomLabel and percent or "Default zoom (" .. percent .. ")"
  end

  local function setStep(step, event)
    if step == zoom.step then return end
    local oldScale, newScale = steps[zoom.step], steps[step]
    local x, y = event.x - viewWidth / 2, event.y - viewHeight / 2
    zoom.x = zoom.x + x / oldScale - x / newScale
    zoom.y = zoom.y + y / oldScale - y / newScale
    zoom.step = step
    dialog:modify { id = "zoom_level", text = zoomText() }
    dialog:repaint()
  end

  local function clampCenter(center, view, picture, scale)
    local half = view / (2 * scale)
    if picture > half then return math.max(0, math.min(picture, center)) end
    return math.max(picture - half, math.min(half, center))
  end

  dialog:canvas {
    width = width,
    height = height,
    autoscaling = false,
    hexpand = false,
    vexpand = false,
    onpaint = function(event)
      local context = event.context
      viewWidth, viewHeight = context.width, context.height
      local scale = steps[zoom.step]
      zoom.x = clampCenter(zoom.x, viewWidth, image.width, scale)
      zoom.y = clampCenter(zoom.y, viewHeight, image.height, scale)
      local x = math.floor(viewWidth / 2 - zoom.x * scale + 0.5)
      local y = math.floor(viewHeight / 2 - zoom.y * scale + 0.5)
      local w, h = math.floor(image.width * scale + 0.5), math.floor(image.height * scale + 0.5)
      local viewport = {
        x = x, y = y, width = w, height = h, sourceX = 0, sourceY = 0,
        scaleX = w / image.width, scaleY = h / image.height
      }
      context.color = Color { r = 0, g = 0, b = 0, a = 255 }
      context:fillRect(Rectangle(0, 0, viewWidth, viewHeight))
      local shown = laced.monitorImage(image)
      context:drawImage(shown, shown.bounds, Rectangle(x, y, w, h))
      paintLayerTints(context, state.cellGeometry, viewport)
      paintTargetCell(context, state.cellGeometry, viewport)
      paintPreviewCursor(context, state.sourceWidth, state.sourceHeight, image.width, image.height, viewport)
    end,
    onwheel = function(event)
      if event.deltaY == 0 then return end
      local step = math.max(1, math.min(#steps, zoom.step + (event.deltaY < 0 and 1 or -1)))
      zoom.pinchScale = steps[step]
      setStep(step, event)
    end,
    ontouchmagnify = function(event)
      zoom.pinchScale = math.max(steps[1], math.min(steps[#steps], zoom.pinchScale * (1 + event.magnification)))
      local step = 1
      while step < #steps and zoom.pinchScale > (steps[step] + steps[step + 1]) / 2 do
        step = step + 1
      end
      setStep(step, event)
    end,
    onmousedown = function(event) dragX, dragY = event.x, event.y end,
    onmousemove = function(event)
      if not dragX or (dragX == event.x and dragY == event.y) then return end
      local scale = steps[zoom.step]
      zoom.x = zoom.x - (event.x - dragX) / scale
      zoom.y = zoom.y - (event.y - dragY) / scale
      dragX, dragY = event.x, event.y
      dialog:repaint()
    end,
    onmouseup = function() dragX, dragY = nil, nil end
  }

  return function()
    dialog:button {
      id = not separateZoomLabel and "zoom_level" or nil,
      text = separateZoomLabel and "Default zoom" or zoomText(),
      hexpand = false,
      onclick = function()
        local changed = zoom.step ~= 1
        zoom.step, zoom.pinchScale = 1, 1
        zoom.x, zoom.y = image.width / 2, image.height / 2
        if changed then dialog:modify { id = "zoom_level", text = zoomText() } end
        dialog:repaint()
      end
    }
    if separateZoomLabel then
      dialog:samerow():label { id = "zoom_level", text = zoomText(), hexpand = false }
    end
  end
end

-- DisplayKit supplies canonical cell colors; display doubling must not halve
-- hires source-cell width. Merge adjacent evidence cells when pixels are doubled.
local function hiresClashReport(report, width, height, doubledPixels)
  local evidence = report.analysis
  assert(report.version == 1 and evidence.width == width and evidence.height == height
      and evidence.layout == "pairedPixels")
  local cellsType = type(evidence.cells)
  assert(cellsType == "table" or cellsType == "userdata")
  local cellWidth = doubledPixels and 16 or 8
  local cells, byPosition = {}, {}
  for _, cell in ipairs(evidence.cells) do
    assert(type(cell.x) == "number" and type(cell.y) == "number"
        and cell.x % 8 == 0 and cell.y % 8 == 0 and cell.x >= 0 and cell.y >= 0
        and cell.width == math.min(8, width - cell.x) and cell.width > 0
        and cell.height == math.min(8, height - cell.y) and cell.height > 0)
    local left = math.floor(cell.x / cellWidth) * cellWidth
    local key = cell.y .. ":" .. left
    local combined = byPosition[key]
    if not combined then
      combined = { x = left, y = cell.y, width = math.min(cellWidth, width - left),
          height = cell.height, colors = {}, color_count = 0 }
      byPosition[key] = combined
      cells[#cells + 1] = combined
    end
    local colorsType = type(cell.color_indices)
    assert(colorsType == "table" or colorsType == "userdata")
    for _, index in ipairs(cell.color_indices) do
      assert(type(index) == "number" and index % 1 == 0 and index >= 0 and index <= 15)
      if not combined.colors[index] then
        combined.colors[index] = true
        combined.color_count = combined.color_count + 1
      end
    end
  end
  local analysis = { version = 1, width = width, height = height, clashes = {} }
  for _, cell in ipairs(cells) do
    if cell.color_count > 2 then
      analysis.clashes[#analysis.clashes + 1] = {
        x = cell.x, y = cell.y, width = cell.width, height = cell.height,
        color_count = cell.color_count, excessive_colors = true,
        missing_background = false, split_pixels = false
      }
    end
  end
  return analysis
end

-- The helper's --render arguments for the document's settings, before the
-- input and output paths, at the document's scale unless another is given.
local function helperRenderArguments(configurationPath, scale)
  local render = { "--render", (scale or presentationScale) .. "x" }
  local function add(...)
    for index = 1, select("#", ...) do
      render[#render + 1] = select(index, ...)
    end
  end
  if emulation == "MAME" then
    -- Its own colors even when they happen to be C64 colors, which would
    -- otherwise make it C64 art at the C64's aspect.
    add("--renderer", "crt-geom-deluxe", "--full-color", "--pixel-aspect", mameSettings.pixelAspect)
    -- Curvature is the document's choice, passed either way.
    add(mameSettings.curvature and "--curvature" or "--no-curvature")
    for _, color in ipairs(mameColors) do
      local value = mameSettings[color.name]
      if value ~= 1 then
        add(color.option, string.format("%.2f", value))
      end
    end
  else
    add("--config", configurationPath)
    if not trueAspect then
      add("--square-pixels")
    end
  end
  return render
end

local function runRender(sourceImage, sourceDescription, temporaryFileStem, onRefresh, sourcePalette, usedTwoToOnePixels)
  local mame = emulation == "MAME"
  local checkedBitmapMode = bitmapMode
  local checkClashes = not mame and clashCheck and not bitmapCanvasMismatch(checkedBitmapMode,
      sourceImage.width // (usedTwoToOnePixels and 2 or 1), sourceImage.height)
  if not app.fs.isFile(Helper.path) then
    app.alert {
      title = "CRT Monitor",
      text = "The crtdisplaykit executable does not exist.",
      buttons = "OK"
    }
    return false
  end

  renderSequence = renderSequence + 1
  temporaryFileStem = temporaryFileStem .. "-" .. renderSequence
  local inputPath = app.fs.joinPath(app.fs.tempPath, "crt-monitor-" .. temporaryFileStem .. "-input.png")
  local outputPath = app.fs.joinPath(app.fs.tempPath, "crt-monitor-" .. temporaryFileStem .. "-output.pam")
  local indexedPath = app.fs.joinPath(app.fs.tempPath, "crt-monitor-" .. temporaryFileStem .. "-indexed.pam")
  local configurationPath = app.fs.joinPath(app.fs.tempPath, "crt-monitor-" .. temporaryFileStem .. "-vice.json")
  removeTemporaryFiles(inputPath, outputPath, indexedPath, configurationPath)
  local saved = pcall(function()
    if sourcePalette then
      sourceImage:saveAs {
        filename = inputPath,
        palette = sourcePalette
      }
    else
      sourceImage:saveAs(inputPath)
    end
  end)
  if not saved then
    removeTemporaryFiles(inputPath, outputPath, indexedPath, configurationPath)
    app.alert {
      title = "CRT Monitor",
      text = "CRT Monitor could not create a temporary render input.",
      buttons = "OK"
    }
    return
  end

  if not mame and not writeVICEConfiguration(configurationPath, viceSettings) then
    removeTemporaryFiles(inputPath, outputPath, indexedPath, configurationPath)
    app.alert {
      title = "CRT Monitor",
      text = "CRT Monitor could not create a temporary render input.",
      buttons = "OK"
    }
    return
  end

  local render = helperRenderArguments(configurationPath)
  render[#render + 1] = inputPath
  render[#render + 1] = outputPath
  local commands = { render }
  local pixelWidth = 2
  if checkClashes then
    -- crtdisplaykit's default output maps the same input to the canonical indices
    -- the render shows and writes them as an indexed PAM, whose cells c64-bitmap.lua
    -- checks. The render fails if either command fails.
    local sprite = previewSprite or app.sprite
    local ratio = sprite and sprite.pixelRatio
    local logicalPixels = sourceImage.width == 160
        or (ratio and ratio.width == 2 * ratio.height)
    pixelWidth = usedTwoToOnePixels and 2 or (logicalPixels and 1 or 2)
    commands[2] = { inputPath, indexedPath }
  end

  local succeeded, errors = Helper.run(commands)
  if renderSuperseded() then
    removeTemporaryFiles(inputPath, outputPath, indexedPath, configurationPath)
    return
  end
  if not succeeded or not app.fs.isFile(outputPath) then
    removeTemporaryFiles(inputPath, outputPath, indexedPath, configurationPath)
    for _, line in ipairs(errors) do
      print("crtdisplaykit: " .. line)
    end
    app.alert {
      title = "CRT Monitor",
      text = "crtdisplaykit did not produce a render. Check the Aseprite console for command output.",
      buttons = "OK"
    }
    return
  end

  local loaded, rendered, clashes = pcall(function()
    local image = Helper.loadImage(outputPath)
    local analysis
    if checkClashes then
      local picture = C64Bitmap.pictureFromImage(Helper.loadImage(indexedPath))
      assert(picture.width == sourceImage.width and picture.height == sourceImage.height)
      if checkedBitmapMode == "Hires" then
        analysis = hiresClashReport(C64Bitmap.bitmapReport(picture, 2), sourceImage.width, sourceImage.height,
            usedTwoToOnePixels)
      else
        analysis = C64Bitmap.multicolorReport(picture, pixelWidth)
      end
    end
    return image, analysis
  end)
  removeTemporaryFiles(inputPath, outputPath, indexedPath, configurationPath)
  if renderSuperseded() then return end
  if not loaded or not rendered then
    print("CRT Monitor: " .. tostring(rendered))
    app.alert {
      title = "CRT Monitor",
      text = "Aseprite could not load the monitor preview.",
      buttons = "OK"
    }
    return
  end

  showRenderedImage(sourceDescription, sourceImage.width, sourceImage.height, rendered, onRefresh, usedTwoToOnePixels, false, clashes)
end

-- Laced pictures: splits the intent, renders both phases in one helper
-- call, and shows them as one laced preview. There is no clash check yet: each
-- phase is its own bitmap, the odd phase's cells sit one pixel over, and the
-- rules the phases share depend on the format.
function laced.render(sourceImage, sourceDescription, temporaryFileStem, onRefresh, sourcePalette)
  if not app.fs.isFile(Helper.path) then
    app.alert {
      title = "CRT Monitor",
      text = "The crtdisplaykit executable does not exist.",
      buttons = "OK"
    }
    return
  end

  renderSequence = renderSequence + 1
  local stem = app.fs.joinPath(app.fs.tempPath, "crt-monitor-" .. temporaryFileStem .. "-" .. renderSequence)
  local configurationPath = stem .. "-vice.json"
  local inputs = { stem .. "-even-input.png", stem .. "-odd-input.png" }
  local outputs = { stem .. "-even-output.pam", stem .. "-odd-output.pam" }
  local function removeFiles()
    removeTemporaryFiles(configurationPath, inputs[1], inputs[2], outputs[1], outputs[2])
  end
  removeFiles()
  local phases = table.pack(laced.split(sourceImage))
  local saved = pcall(function()
    for index = 1, 2 do
      if sourcePalette then
        phases[index]:saveAs { filename = inputs[index], palette = sourcePalette }
      else
        phases[index]:saveAs(inputs[index])
      end
    end
  end)
  if not saved or not writeVICEConfiguration(configurationPath, viceSettings) then
    removeFiles()
    app.alert {
      title = "CRT Monitor",
      text = "CRT Monitor could not create a temporary render input.",
      buttons = "OK"
    }
    return
  end

  local commands = {}
  for index = 1, 2 do
    local render = { "--render", presentationScale .. "x", "--config", configurationPath }
    if not trueAspect then render[#render + 1] = "--square-pixels" end
    render[#render + 1] = inputs[index]
    render[#render + 1] = outputs[index]
    commands[index] = render
  end
  local succeeded, errors = Helper.run(commands)
  if renderSuperseded() then
    removeFiles()
    return
  end
  if not succeeded or not app.fs.isFile(outputs[1]) or not app.fs.isFile(outputs[2]) then
    removeFiles()
    for _, line in ipairs(errors) do
      print("crtdisplaykit: " .. line)
    end
    app.alert {
      title = "CRT Monitor",
      text = "crtdisplaykit did not produce a render. Check the Aseprite console for command output.",
      buttons = "OK"
    }
    return
  end

  local loaded, even, odd = pcall(function()
    return Helper.loadImage(outputs[1]), Helper.loadImage(outputs[2])
  end)
  removeFiles()
  if renderSuperseded() then return end
  if not loaded or not even or not odd then
    print("CRT Monitor: " .. tostring(even))
    app.alert {
      title = "CRT Monitor",
      text = "Aseprite could not load the monitor preview.",
      buttons = "OK"
    }
    return
  end

  showRenderedImage(sourceDescription, sourceImage.width, sourceImage.height, even, onRefresh, false, false, nil,
      { even, odd })
end

-- Exclude annotations in a disposable copy, without toggling source visibility.
local function withPreviewArtwork(sprite, draw)
  if not findLayer(sprite.layers, isAnnotationLayer) then return draw(sprite) end
  local previousSprite, previousLayer, previousFrame = app.sprite, app.layer, app.frame
  local temporarySprite, result
  local ok, failure = pcall(function()
    temporarySprite = Sprite(sprite)
    local function removeAnnotations(layers)
      for index = #layers, 1, -1 do
        local layer = layers[index]
        if isAnnotationLayer(layer) then
          temporarySprite:deleteLayer(layer)
        elseif layer.isGroup then
          removeAnnotations(layer.layers)
        end
      end
    end
    removeAnnotations(temporarySprite.layers)
    result = table.pack(draw(temporarySprite))
  end)
  if temporarySprite then temporarySprite:close() end
  if previousSprite then
    app.sprite = previousSprite
    app.layer = previousLayer
    app.frame = previousFrame
  end
  if not ok then error(failure) end
  return table.unpack(result, 1, result.n)
end

-- Visible reference cels in stacking order, read from the user's document: a
-- duplicated document reports a scaled reference cel at its image size, so a
-- copy takes each reference's on-canvas placement from here.
local function referencePlacements(sprite, frameNumber)
  local placements = {}
  local function collect(layers)
    for _, layer in ipairs(layers) do
      if layer.isVisible and not isAnnotationLayer(layer) then
        if layer.isGroup then
          collect(layer.layers)
        elseif layer.isReference then
          local cel = layer:cel(frameNumber)
          table.insert(placements, cel and {
            bounds = cel.bounds, width = cel.image.width, height = cel.image.height
          } or false)
        end
      end
    end
  end
  collect(sprite.layers)
  return placements
end

-- A reference with more pixels than its place on the canvas shows.
local function hasDetailedReference(placements)
  for _, placement in ipairs(placements) do
    if placement and (placement.width > placement.bounds.width or placement.height > placement.bounds.height) then
      return true
    end
  end
  return false
end

-- Shrinking smoothly halves first, so a large reduction averages every
-- source pixel instead of sampling a few; enlarging stays nearest-neighbor.
local function resampledReference(source, width, height, smooth)
  local pixels = Image(source)
  if smooth then
    while pixels.width >= width * 2 and pixels.height >= height * 2 do
      pixels:resize { width = math.ceil(pixels.width / 2), height = math.ceil(pixels.height / 2), method = "bilinear" }
    end
  end
  if pixels.width ~= width or pixels.height ~= height then
    pixels:resize { width = width, height = height, method = smooth and "bilinear" or "nearest" }
  end
  return pixels
end

-- drawSprite omits reference layers. Materialize them only in a disposable
-- document so Aseprite still owns layer order, group blending, and clipping.
-- An image larger than the sprite composites at its own size: artwork layers
-- scale nearest-neighbor as the unprocessed preview does, while reduced
-- references resample smoothly from their own pixels and keep their detail.
-- Placements come from referencePlacements on the user's document.
local function drawPreviewComposite(image, sprite, frameNumber, placements)
  local references = {}
  local function collect(layers)
    for _, layer in ipairs(layers) do
      if layer.isVisible and not isAnnotationLayer(layer) then
        if layer.isGroup then
          collect(layer.layers)
        elseif layer.isReference then
          table.insert(references, layer)
        end
      end
    end
  end
  collect(sprite.layers)
  local scaleX, scaleY = image.width / sprite.width, image.height / sprite.height
  local scaled = scaleX ~= 1 or scaleY ~= 1
  if #references == 0 and not scaled then
    image:drawSprite(sprite, frameNumber)
    return false
  end

  local previousSprite = app.sprite
  local previousLayer = app.layer
  local previousFrame = app.frame
  local temporarySprite
  local ok, failure = pcall(function()
    temporarySprite = Sprite(sprite)
    app.sprite = temporarySprite
    -- Reference cels can contain full RGB images even in an indexed document.
    -- Convert only the disposable copy before making them ordinary layers.
    if temporarySprite.colorMode ~= ColorMode.RGB then
      app.command.ChangePixelFormat { format = "rgb", ui = false }
      if temporarySprite.colorMode ~= ColorMode.RGB then
        error("Could not create an RGB copy for the reference preview.")
      end
    end
    if scaled then
      app.command.SpriteSize { ui = false, width = image.width, height = image.height,
                               lockRatio = false, method = "nearest" }
      if temporarySprite.width ~= image.width or temporarySprite.height ~= image.height then
        error("Could not resize the copy for the reference preview.")
      end
    end
    references = {}
    collect(temporarySprite.layers)
    for index, reference in ipairs(references) do
      local replacement = temporarySprite:newLayer()
      replacement.parent = reference.parent
      replacement.stackIndex = reference.stackIndex
      replacement.opacity = reference.opacity
      replacement.blendMode = reference.blendMode
      local cel = reference:cel(frameNumber)
      local placement = placements and placements[index]
      if cel and placement and placement.width == cel.image.width and placement.height == cel.image.height then
        local source = placement.bounds
        local left = math.floor(source.x * scaleX + 0.5)
        local top = math.floor(source.y * scaleY + 0.5)
        local width = math.max(1, math.floor((source.x + source.width) * scaleX + 0.5) - left)
        local height = math.max(1, math.floor((source.y + source.height) * scaleY + 0.5) - top)
        local smooth = scaled and (cel.image.width > width or cel.image.height > height)
        local copy = temporarySprite:newCel(replacement, frameNumber,
            resampledReference(cel.image, width, height, smooth), Point(left, top))
        copy.opacity = cel.opacity
        copy.zIndex = cel.zIndex
      elseif cel then
        -- Unmatched structure: use the copy's own placement, which SpriteSize
        -- recomputes for scaled copies.
        local bounds = cel.bounds
        local smooth = scaled and (cel.image.width > bounds.width or cel.image.height > bounds.height)
        local copy = temporarySprite:newCel(replacement, frameNumber,
            resampledReference(cel.image, bounds.width, bounds.height, smooth), Point(bounds.x, bounds.y))
        copy.opacity = cel.opacity
        copy.zIndex = cel.zIndex
      end
      temporarySprite:deleteLayer(reference)
    end
    image:drawSprite(temporarySprite, frameNumber)
  end)
  if temporarySprite then
    temporarySprite:close()
  end
  if previousSprite then
    app.sprite = previousSprite
    app.layer = previousLayer
    app.frame = previousFrame
  end
  if not ok then
    error(failure)
  end
  if scaled then return nil end

  -- Hidden or fully covered references should not switch off CRT rendering.
  local artworkOnly = Image(sprite.width, sprite.height, ColorMode.RGB)
  artworkOnly:drawSprite(sprite, frameNumber)
  return not image:isEqual(artworkOnly)
end

makeActiveFrameImage = function()
  local sprite = previewSprite or app.sprite
  local frameNumber = previewFrameNumber
  if not frameNumber and app.frame then
    frameNumber = app.frame.frameNumber
  end
  if not sprite or not frameNumber then
    app.alert {
      title = "CRT Monitor",
      text = "Open an image before rendering the active frame.",
      buttons = "OK"
    }
    return nil
  end

  local managed = managedPaletteSprite == sprite and sprite.colorMode == ColorMode.INDEXED
  local sourceDescription = string.format("Active frame %d, %s", frameNumber,
      emulation == "MAME" and "MAME" or managed and "VICE palette" or "Your own palette")
  local placements = referencePlacements(sprite, frameNumber)
  if emulation == "MAME" then
    -- The helper draws any composite in its own colors over black, so MAME
    -- has nothing to check.
    return withPreviewArtwork(sprite, function(artwork)
      local image = Image(sprite.width, sprite.height, ColorMode.RGB)
      drawPreviewComposite(image, artwork, frameNumber, placements)
      return image, sourceDescription
    end)
  end
  return withPreviewArtwork(sprite, function(artwork)
    local image = Image(sprite.width, sprite.height, ColorMode.RGB)
    local referenceContributes = drawPreviewComposite(image, artwork, frameNumber, placements)

    local opaque = opaqueRenderCopy(image)
    if not opaque or not fitsC64Preview(opaque) then
      local detailedPreview = nil
      if referenceContributes and hasDetailedReference(placements) then
        -- The preview size is known only after the caller's pixel doubling;
        -- this composites again at that size from a fresh annotation-free copy.
        detailedPreview = function(width, height)
          return withPreviewArtwork(sprite, function(detailArtwork)
            local preview = Image(width, height, ColorMode.RGB)
            drawPreviewComposite(preview, detailArtwork, frameNumber, placements)
            return preview
          end)
        end
      end
      return image, sourceDescription, nil, unprocessedReason(image, opaque), detailedPreview
    end

    if managed and not referenceContributes then
      -- Preserve canonical index identity for managed artwork. The RGB composite
      -- above is retained for fallback if the document gained non-C64 indices.
      local indexed = Image(ImageSpec {
        width = sprite.width,
        height = sprite.height,
        colorMode = ColorMode.INDEXED,
        transparentColor = 16
      })
      indexed:drawSprite(artwork, frameNumber)
      indexed = opaqueRenderCopy(indexed)
      if fitsC64Preview(indexed) then
        return indexed, sourceDescription, canonicalDocumentPalette()
      end
      return image, sourceDescription, nil, "palette entries beyond the 16 C64 colors"
    end

    -- Reference images keep their own RGB colors, including in managed documents.
    -- Send the complete eligible composite through the renderer's color mapping.
    return opaque, sourceDescription
  end)
end

-- A monitor is live when Aseprite has the native view. A laced VICE picture is
-- live only when the view also plays laced pictures, CRTMonitor.laced;
-- otherwise the helper renders its phases.
function live.eligible(sprite, frameNumber)
  if not CRTMonitor or CRTMonitor.version ~= 1 or not sprite or not frameNumber then return false end
  return not (laced.intent and emulation ~= "MAME") or CRTMonitor.laced == true
end

-- Every annotation layer, which the monitor leaves out as withPreviewArtwork does.
function live.annotationLayerIds(layers, ids)
  ids = ids or {}
  for _, layer in ipairs(layers) do
    if isAnnotationLayer(layer) then
      ids[#ids + 1] = layer.id
    elseif layer.isGroup then
      live.annotationLayerIds(layer.layers, ids)
    end
  end
  return ids
end

-- CRTMonitor's options for the document: the settings the helper gets, VICE's
-- on its resource scales as writeVICEConfiguration writes them, and MAME's
-- colors rounded as helperRenderArguments writes them.
function live.options(sprite, usedTwoToOnePixels)
  local options = {
    emulation = emulation, scale = live.scale, trueAspect = trueAspect,
    doubleWidth = usedTwoToOnePixels and true or false,
    managedPalette = managedPaletteSprite == sprite and sprite.colorMode == ColorMode.INDEXED,
    exclude = live.annotationLayerIds(sprite.layers)
  }
  -- The view splits a laced picture as laced.split does, and alternates its
  -- phases or shows their blend, following Flicker.
  if laced.intent and emulation ~= "MAME" then
    options.laced, options.lacedFlicker = true, laced.flicker
  end
  if emulation == "MAME" then
    options.mame = { pixelAspect = mameSettings.pixelAspect, curvature = mameSettings.curvature }
    for _, color in ipairs(mameColors) do
      options.mame[color.name] = tonumber(string.format("%.2f", mameSettings[color.name]))
    end
  else
    options.vice = live.viceOptions()
  end
  return options
end

-- VICE's settings on its resource scales, as writeVICEConfiguration writes them.
function live.viceOptions()
  local vice = { model = viceSettings.model }
  for name, range in pairs(viceRanges) do
    vice[name] = math.floor(range.offset + viceSettings[name] * range.scale + 0.5)
  end
  return vice
end

-- CRT options reach the live view as they change, at the view's frame rate;
-- the rest of the refresh (the managed palette, the saved profile, clash
-- checks, and the 2x detail window) waits for a pause.
function live.retune()
  local state, current = dialogs.previewState, live.current
  if not (dialogs.preview and state and state.live and current) then return end
  current.options = live.options(current.sprite, current.options.doubleWidth)
  dialogs.preview:crtmonitor(live.viewOptions(state.rendered.width, state.rendered.height, false))
end

-- dialog:crtmonitor's arguments for the latest live render.
function live.viewOptions(width, height, refresh, onpaint)
  local current = live.current
  local options = {}
  for key, value in pairs(current.options) do options[key] = value end
  options.id = "monitor"
  options.sprite = current.sprite
  options.frame = current.frameNumber
  options.width, options.height = width, height
  options.live = autoRefresh
  options.refresh = refresh
  options.hexpand, options.vexpand = true, true
  options.onpaint = onpaint
  return options
end

-- makeActiveFrameImage, performRenderImage, and runRender in process: the
-- native composite without annotation layers, checked and prepared as they
-- would, rendered as the helper renders it, with the same clash check. The
-- view then draws the same picture by itself while the document changes.
function live.render(onRefresh, usedTwoToOnePixels)
  local sprite = previewSprite or app.sprite
  local frameNumber = previewFrameNumber or app.frame.frameNumber
  local options = live.options(sprite, usedTwoToOnePixels)
  local sourceDescription = string.format("Active frame %d, %s", frameNumber,
      emulation == "MAME" and "MAME" or options.managedPalette and "VICE palette" or "Your own palette")
  local sourceImage, raw, reason = CRTMonitor.source(sprite, frameNumber, options)
  live.current = { sprite = sprite, frameNumber = frameNumber, options = options, sourceImage = sourceImage }
  if raw then
    showRenderedImage(sourceDescription, sourceImage.width, sourceImage.height,
        unprocessedPreviewImage(sourceImage, live.scale), onRefresh, usedTwoToOnePixels, reason)
    return
  end

  local checkedBitmapMode = bitmapMode
  -- A laced picture has no clash check, as on the helper's path.
  local checkClashes = emulation ~= "MAME" and clashCheck and not bitmapCanvasMismatch(checkedBitmapMode,
      sourceImage.width // (usedTwoToOnePixels and 2 or 1), sourceImage.height) and not options.laced
  local loaded, rendered, clashes = pcall(function()
    -- The view renders a laced picture's phases itself; the monitor takes its
    -- size from the first, as the helper's path does.
    local image = CRTMonitor.render(options.laced and (laced.split(sourceImage)) or sourceImage, options)
    local analysis
    if checkClashes then
      local picture = C64Bitmap.pictureFromImage(CRTMonitor.indexed(sourceImage))
      if checkedBitmapMode == "Hires" then
        analysis = hiresClashReport(C64Bitmap.bitmapReport(picture, 2), sourceImage.width, sourceImage.height,
            usedTwoToOnePixels)
      else
        local ratio = sprite.pixelRatio
        local logicalPixels = sourceImage.width == 160 or (ratio and ratio.width == 2 * ratio.height)
        analysis = C64Bitmap.multicolorReport(picture, usedTwoToOnePixels and 2 or (logicalPixels and 1 or 2))
      end
    end
    return image, analysis
  end)
  if not loaded then
    print("CRT Monitor: " .. tostring(rendered))
    app.alert {
      title = "CRT Monitor",
      text = "CRTDisplayKit did not produce a render. Check the Aseprite console for its message.",
      buttons = "OK"
    }
    return
  end
  showRenderedImage(sourceDescription, sourceImage.width, sourceImage.height, rendered, onRefresh,
      usedTwoToOnePixels, false, clashes)
end

-- Export writes the helper's render, as it always has, from the live render's
-- source: for a laced picture, the blend of its two phases' renders, as
-- laced.render makes them. Returns nil after telling the user when the helper
-- fails.
function live.helperRender(sourceImage)
  renderSequence = renderSequence + 1
  local stem = app.fs.joinPath(app.fs.tempPath, "crt-monitor-export-" .. renderSequence)
  local configurationPath = stem .. "-vice.json"
  local sources, inputs, outputs = { sourceImage }, { stem .. "-input.png" }, { stem .. "-output.pam" }
  local lacedPicture = live.current and live.current.options.laced
  if lacedPicture then
    sources = table.pack(laced.split(sourceImage))
    inputs = { stem .. "-even-input.png", stem .. "-odd-input.png" }
    outputs = { stem .. "-even-output.pam", stem .. "-odd-output.pam" }
  end
  local function removeFiles()
    removeTemporaryFiles(configurationPath, table.unpack(inputs))
    removeTemporaryFiles(table.unpack(outputs))
  end
  removeFiles()
  -- Helper execution can pump UI events; renders wait, as they do for Export.
  renderInProgress = true
  local ok, image = pcall(function()
    if emulation ~= "MAME" and not writeVICEConfiguration(configurationPath, viceSettings) then
      error("could not write the VICE configuration")
    end
    local commands = {}
    for index, source in ipairs(sources) do
      source:saveAs(inputs[index])
      local render = helperRenderArguments(configurationPath, live.scale)
      render[#render + 1] = inputs[index]
      render[#render + 1] = outputs[index]
      commands[index] = render
    end
    local succeeded, errors = Helper.run(commands)
    for _, path in ipairs(outputs) do
      if not succeeded or not app.fs.isFile(path) then error(table.concat(errors, "\n")) end
    end
    if not lacedPicture then return Helper.loadImage(outputs[1]) end
    return laced.blend({ phases = { Helper.loadImage(outputs[1]), Helper.loadImage(outputs[2]) } })
  end)
  renderInProgress = false
  removeFiles()
  if not ok then
    print("crtdisplaykit: " .. tostring(image))
    app.alert {
      title = "CRT Monitor",
      text = "crtdisplaykit did not produce a render. Check the Aseprite console for command output.",
      buttons = "OK"
    }
    if pendingRenderRequest and dialogs.preview and activeFrameRefresh then previewRefreshTimer:start() end
    return nil
  end
  return image
end

local function performRenderImage(imageFactory, temporaryFileStem, refreshable)
  local liveSprite = previewSprite or app.sprite
  if refreshable and imageFactory == makeActiveFrameImage
      and live.eligible(liveSprite, previewFrameNumber or (app.frame and app.frame.frameNumber)) then
    live.render(function() renderImage(imageFactory, temporaryFileStem, true) end,
        emulation ~= "MAME" and bitmapMode == "Multicolor" and drawsLogicalPixels(liveSprite) and not laced.intent)
    return
  end
  live.current = nil
  local sourceImage, sourceDescription, sourcePalette, unprocessed, detailedPreview = imageFactory()
  if not sourceImage or renderSuperseded() then
    return
  end

  -- A laced intent is already hires-wide.
  local usedTwoToOnePixels = refreshable and emulation ~= "MAME" and bitmapMode == "Multicolor"
      and drawsLogicalPixels(liveSprite) and not laced.intent
  if usedTwoToOnePixels then
    sourceImage = doubleHorizontalPixels(sourceImage)
  end

  local onRefresh = nil
  if refreshable then
    onRefresh = function()
      renderImage(imageFactory, temporaryFileStem, true)
    end
  end

  if unprocessed then
    local preview = unprocessedPreviewImage(sourceImage)
    if detailedPreview then
      -- Same monitor size, with high-resolution references resampled into it.
      preview = detailedPreview(preview.width, preview.height)
    end
    showRenderedImage(sourceDescription, sourceImage.width, sourceImage.height,
        preview, onRefresh, usedTwoToOnePixels, unprocessed)
  elseif laced.intent and emulation ~= "MAME" then
    laced.render(sourceImage, sourceDescription, temporaryFileStem, onRefresh, sourcePalette)
  else
    runRender(sourceImage, sourceDescription, temporaryFileStem, onRefresh, sourcePalette, usedTwoToOnePixels)
  end
end

renderImage = function(imageFactory, temporaryFileStem, refreshable)
  pendingRenderRequest = { imageFactory, temporaryFileStem, refreshable }
  if renderInProgress or dialogs.export then return end
  renderInProgress = true
  -- Helper execution can pump UI events. Coalesce those requests instead of
  -- recursively rendering or sharing temporary files with an in-flight job.
  local ok, failure = pcall(function()
    while pendingRenderRequest do
      local request = pendingRenderRequest
      pendingRenderRequest = nil
      activeRenderEpoch = renderEpoch
      if previewRefreshTimer.isRunning then previewRefreshTimer:stop() end
      if request[3] then
        -- This render covers every queued automatic refresh.
        pendingRefreshNeedsRender = false
        renderedContentSignature = previewContentSignature(previewSprite or app.sprite,
            previewFrameNumber or (app.frame and app.frame.frameNumber))
      end
      performRenderImage(table.unpack(request, 1, 3))
      if previewRefreshTimer.isRunning then
        previewRefreshTimer:stop()
        pendingRenderRequest = pendingRenderRequest or request
      end
    end
  end)
  renderInProgress = false
  activeRenderEpoch = nil
  if not ok then
    pendingRenderRequest = nil
    error(failure)
  end
end

local function detachPreviewSprite()
  if previewSprite and previewSpriteChangeListener then
    previewSprite.events:off(previewSpriteChangeListener)
  end
  if previewSprite and previewSpriteLayerVisibilityListener then
    previewSprite.events:off(previewSpriteLayerVisibilityListener)
  end
  previewSprite = nil
  previewSpriteChangeListener = nil
  previewSpriteLayerVisibilityListener = nil
  previewLayerVisibilitySignature = nil
  clashLayerStructureAllowed = true
end

local function watchPreviewSprite(sprite)
  if previewSprite == sprite then
    return
  end

  detachPreviewSprite()
  previewSprite = sprite
  if sprite then
    previewLayerVisibilitySignature = layerVisibilitySignature(sprite)
    previewSpriteChangeListener = sprite.events:on("change", function(event)
      if not updatingClashLayer then
        clashLayerStructureAllowed = not (event and event.fromUndo)
      end
      refreshDocumentProfileSummary()
      schedulePreviewRefresh(true)
    end)
    if app.apiVersion >= 34 then
      previewSpriteLayerVisibilityListener = sprite.events:on("layervisibility", function()
        -- Annotation layers are outside the signature; their tint only repaints.
        updateLayerTints()
        local signature = layerVisibilitySignature(sprite)
        if signature ~= previewLayerVisibilitySignature then
          previewLayerVisibilitySignature = signature
          schedulePreviewRefresh()
        end
      end)
    elseif layerVisibilityWatchTimer and not layerVisibilityWatchTimer.isRunning then
      layerVisibilityWatchTimer:start()
    end
  end
end

previewRefreshTimer = Timer {
  interval = 0.05,
  ontick = function()
    previewRefreshTimer:stop()
    if not activeFrameRefresh or not dialogs.preview then return end
    local needsRender = pendingRefreshNeedsRender
    pendingRefreshNeedsRender = false
    if not needsRender then
      local signature = previewContentSignature(previewSprite, previewFrameNumber)
      needsRender = signature == nil or signature ~= renderedContentSignature
    end
    if needsRender then
      activeFrameRefresh()
    else
      -- A rename can still add or remove a SWITCH or source layer, and an
      -- annotation layer's opacity sets its monitor tint.
      updateUntouchedCellsLayer(previewSprite, previewFrameNumber, true)
      updateLayerTints()
    end
  end
}

layerVisibilityWatchTimer = Timer {
  interval = 0.1,
  ontick = function()
    if not dialogs.preview or not previewSprite then
      layerVisibilityWatchTimer:stop()
      return
    end

    updateLayerTints()
    local signature = layerVisibilitySignature(previewSprite)
    if signature ~= previewLayerVisibilitySignature then
      previewLayerVisibilitySignature = signature
      schedulePreviewRefresh()
    end
  end
}

advancedSettingsRefreshTimer = Timer {
  interval = 0.15,
  ontick = function()
    advancedSettingsRefreshTimer:stop()
    if emulation == "VICE" then
      refreshAdvancedPalette()
      updateManagedDocumentPalette()
    end
    saveDocumentProfile(previewSprite)
    if activeFrameRefresh and dialogs.preview then
      activeFrameRefresh()
    end
  end
}

previewCursorTimer = Timer {
  interval = 1 / 30,
  ontick = function()
    if not dialogs.preview or not previewSprite then
      previewCursorTimer:stop()
      return
    end
    -- Editors can disappear while a document or window is being closed.
    local ok, cursor = pcall(readPreviewCursor)
    if not ok then cursor = nil end
    local previous = previewCursor
    previewCursor = cursor
    if cursor then
      previewLoupePoint = { x = cursor.x, y = cursor.y }
    end
    if (previous == nil) ~= (cursor == nil)
        or (previous and cursor and (previous.x ~= cursor.x or previous.y ~= cursor.y
            or previous.red ~= cursor.red or previous.green ~= cursor.green
            or previous.blue ~= cursor.blue or previous.brush ~= cursor.brush)) then
      dialogs.preview:repaint()
      if dialogs.detail then
        dialogs.detail:repaint()
      end
    end
  end
}

-- Laced pictures: alternates the rendered phases every 20 ms, a PAL
-- frame, as C64 Graphics Explorer and the web component play laced pairs.
-- Aseprite's timers follow its UI loop, not the display's refresh, and stop
-- while the helper renders.
laced.timer = Timer {
  interval = 0.02,
  ontick = function()
    if not dialogs.preview or not laced.preview or not laced.flicker then
      laced.timer:stop()
      return
    end
    laced.phaseIndex = 3 - laced.phaseIndex
    dialogs.preview:repaint()
    if dialogs.detail then
      dialogs.detail:repaint()
    end
  end
}

-- Document changes render only if they change the monitor input; frame,
-- visibility, and other explicit requests always render.
schedulePreviewRefresh = function(documentChange)
  if updatingClashLayer or not autoRefresh or not activeFrameRefresh then
    return
  end

  if not documentChange then
    pendingRefreshNeedsRender = true
  end
  if previewRefreshTimer.isRunning then
    previewRefreshTimer:stop()
  end
  previewRefreshTimer:start()
end

scheduleAdvancedSettingsRefresh = function()
  if not activeFrameRefresh or not dialogs.preview then
    return
  end
  live.retune()
  if CRTMonitor and emulation == "VICE" then refreshAdvancedPalette() end

  if advancedSettingsRefreshTimer.isRunning then
    advancedSettingsRefreshTimer:stop()
  end
  advancedSettingsRefreshTimer:start()
end

stopPreviewTracking = function()
  if dialogs.export then dialogs.export:close() end
  detectedBackground = nil
  if dialogs.info then
    dialogs.info:close()
  end
  dialogs.previewInfo = nil
  dialogs.infoBounds = nil
  renderEpoch = renderEpoch + 1
  pendingRenderRequest = nil
  renderedContentSignature = nil
  pendingRefreshNeedsRender = false
  if dialogs.detail then
    dialogs.detail:close()
  end
  dialogs.detailPreview = nil
  dialogs.detailBounds = nil
  dialogs.detailDockedPosition = nil
  untouchedCellsMarks = nil
  previewLayerTints = nil
  laced.preview = nil
  if laced.timer.isRunning then
    laced.timer:stop()
  end
  if activeFrameRefresh and not removingDocumentProfile and app.sprite == previewSprite then
    saveDocumentProfile(previewSprite)
  end
  removingDocumentProfile = false
  activeFrameRefresh = nil
  if previewCursorTimer.isRunning then
    previewCursorTimer:stop()
  end
  previewCursor = nil
  previewCursorBrush = nil
  previewLoupePoint = nil
  if previewRefreshTimer.isRunning then
    previewRefreshTimer:stop()
  end
  if layerVisibilityWatchTimer.isRunning then
    layerVisibilityWatchTimer:stop()
  end
  if advancedSettingsRefreshTimer.isRunning then
    advancedSettingsRefreshTimer:stop()
  end
  detachPreviewSprite()
  previewFrameNumber = nil
  if previewSiteChangeListener then
    app.events:off(previewSiteChangeListener)
    previewSiteChangeListener = nil
  end
end

startPreviewTracking = function()
  if previewSiteChangeListener then
    return
  end

  local sprite = app.sprite
  watchPreviewSprite(sprite)
  local frame = app.frame
  previewFrameNumber = frame and frame.frameNumber or nil
  previewSiteChangeListener = app.events:on("sitechange", function()
    if app.sprite == previewSprite and app.frame then
      local frameNumber = app.frame.frameNumber
      if frameNumber ~= previewFrameNumber then
        previewFrameNumber = frameNumber
        schedulePreviewRefresh()
      end
    end
  end)
end

local function monitoredSwitchLayers()
  if not dialogs.preview or not previewSprite or app.sprite ~= previewSprite then
    return {}
  end
  return findLayers(previewSprite.layers, isSwitchLayer)
end

local function monitoredClashLayer()
  -- A laced picture's monitor has no clash checks to toggle.
  if emulation == "MAME" or laced.intent or not dialogs.preview or not previewSprite or app.sprite ~= previewSprite then
    return nil
  end
  return findClashLayer(previewSprite.layers)
end

local function monitoredUntouchedCellsLayer()
  if emulation == "MAME" or not dialogs.preview or not previewSprite or app.sprite ~= previewSprite then
    return nil
  end
  return findLayer(previewSprite.layers, isUntouchedCellsLayer)
end

function init(plugin)
  Helper = dofile(app.fs.joinPath(plugin.path, "crtdisplaykit-helper.lua"))
  -- The helper's file and command access, made from this script so that
  -- Aseprite asks to trust this one script. Each call keeps its results in
  -- locals: a tail call could leave the helper's function as the caller.
  Helper.access = {
    open = function(path, mode)
      local file, message = io.open(path, mode)
      return file, message
    end,
    remove = function(path)
      local removed, message = os.remove(path)
      return removed, message
    end,
    rename = function(from, to)
      local renamed, message = os.rename(from, to)
      return renamed, message
    end,
    execute = function(command)
      local ok, kind, code = os.execute(command)
      return ok, kind, code
    end,
    makeAllDirectories = function(path)
      local made = app.fs.makeAllDirectories(path)
      return made
    end
  }
  -- One package holds each system's helper.
  if Helper.windows then
    Helper.path = app.fs.joinPath(plugin.path, "bin", "windows", "crtdisplaykit-jobs.exe")
  elseif app.os and app.os.linux then
    Helper.path = app.fs.joinPath(plugin.path, "bin", "linux", "crtdisplaykit")
  else
    Helper.path = app.fs.joinPath(plugin.path, "bin", "macos", "crtdisplaykit")
  end
  extensionPreferences = plugin.preferences
  C64Bitmap = dofile(app.fs.joinPath(plugin.path, "c64-bitmap.lua"))
  plugin:newCommand {
    id = "C64NewDocument",
    title = "New C64 Document...",
    group = "file_new",
    onenabled = function() return app.isUIAvailable end,
    onclick = showNewC64DocumentDialog
  }
  plugin:newCommand {
    id = "C64ImportLacedPair",
    title = "Import Laced Pair...",
    group = "file_import",
    onenabled = function() return app.isUIAvailable end,
    onclick = laced.showImportDialog
  }
  plugin:newCommand {
    id = "C64PictureWorkshop",
    title = "CRT Monitor...",
    group = "view_new",
    onenabled = function()
      return app.isUIAvailable and app.sprite ~= nil
    end,
    onclick = function()
      local sprite = app.sprite
      if previewSprite and previewSprite ~= sprite then
        if dialogs.preview then dialogs.preview:close() else stopPreviewTracking() end
      end
      local profile = loadDocumentProfile(sprite)
      if profile then
        restoreDocumentProfile(sprite, profile)
        if emulation == "VICE" then
          refreshAdvancedPalette()
          updateManagedDocumentPalette()
        end
        renderImage(makeActiveFrameImage, "active-frame", true)
      else
        resetSessionSettings()
        managedPaletteSprite = nil
        -- The live view draws at the display's resolution, so it skips the screen scaling check.
        if CRTMonitor or checkScreenScaling() then showEmulationDialog() end
      end
    end
  }
  plugin:newCommand {
    id = "C64ToggleClashLayer",
    title = "Toggle Color Clashes Layer",
    group = "view_new",
    onenabled = function()
      return app.isUIAvailable and monitoredClashLayer() ~= nil
    end,
    onclick = function()
      local layer = monitoredClashLayer()
      if not layer then return end
      setClashChecking(not layer.isVisible, layer)
    end
  }
  if angeldayFeatures then
    plugin:newCommand {
      id = "C64ToggleUntouchedCellsLayer",
      title = "Toggle Untouched Cells Layer",
      group = "view_new",
      onenabled = function()
        return app.isUIAvailable and monitoredUntouchedCellsLayer() ~= nil
      end,
      onclick = function()
        local layer = monitoredUntouchedCellsLayer()
        if not layer then return end
        layer.isVisible = not layer.isVisible
        app.refresh()
        updateLayerTints()
      end
    }
    plugin:newCommand {
      id = "C64ToggleSwitchLayer",
      title = "Toggle SWITCH Layers",
      group = "view_new",
      onenabled = function()
        return app.isUIAvailable and #monitoredSwitchLayers() > 0
      end,
      onclick = function()
        local layers = monitoredSwitchLayers()
        if #layers == 0 then return end
        -- Mixed states hide everything first, so the layers switch together.
        local visible = false
        for _, layer in ipairs(layers) do
          if layer.isVisible then visible = true; break end
        end
        for _, layer in ipairs(layers) do layer.isVisible = not visible end
        app.refresh()
        schedulePreviewRefresh()
      end
    }
  end
end

function exit(plugin)
  if dialogs.newDocument then dialogs.newDocument:close() end
  if laced.importDialog then laced.importDialog:close() end
  stopPreviewTracking()
  if dialogs.preview then
    dialogs.preview:close()
  end
  if dialogs.about then
    dialogs.about:close()
  end
end
