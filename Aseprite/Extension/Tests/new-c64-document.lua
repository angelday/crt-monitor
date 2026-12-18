local file = assert(io.open('Aseprite/Extension/src/c64-crt-monitor.lua', 'rb'))
local source = file:read('*a')
file:close()
local palette = assert(source:match('(local canonicalC64Palette = {.-\n})'))
local vice = assert(source:match("(%-%- VICE's display settings in the units.-)\nviceSettings = defaultVICESettings%(%)"))
local profile = assert(source:match('(%-%- A document profile:.-)\nlocal function sessionProfile'))
local paletteFactory = assert(source:match('(local function canonicalDocumentPalette.-)\nlocal function resetSessionSettings'))
local create = assert(source:match('(local function createC64Document.-)\nlocal function showNewC64DocumentDialog'))
local reset = assert(source:match('(local function resetSessionSettings.-)\nlocal function loadDocumentProfile'))
local restore = assert(source:match('(local function restoreDocumentProfile.-)\nlocal function createC64Document'))
local previous = { saved = { schema = 2, viceBrightness = 19 }, grid = { show = { grid = false } } }
local previousLayer, previousFrame = {}, { frameNumber = 9 }
local created, failPalette = {}, false
local session = { brightness = 19 }
local env = setmetatable({
  viceSettings = session, bitmapMode = 'Hires', laced = { intent = false, flicker = true },
  managedPaletteSprite = previous, previewSprite = previous, dialogs = {},
  profileSchemaVersion = 2, extensionPropertyKey = 'monitor',
  ColorMode = { INDEXED = 'indexed' },
  Color = function(value) return value end,
  ImageSpec = function(value) return value end,
  Size = function(width, height) return { width = width, height = height } end,
  Rectangle = function(x, y, width, height) return { x = x, y = y, width = width, height = height } end,
  Palette = function(size) return { size = size, setColor = function(self, index, color) self[index] = color end } end,
  app = { sprite = previous, layer = previousLayer, frame = previousFrame,
    transaction = function(_, callback) callback() end,
    preferences = { document = function(sprite) return sprite.grid end },
    refresh = function() end }
}, { __index = _G })
env.Sprite = function(spec)
  local image = { clear = function(self) self.fill = spec.transparentColor end }
  local sprite = { width = spec.width, height = spec.height, colorMode = spec.colorMode,
    transparentColor = spec.transparentColor, cels = {{ image = image }}, grid = { show = {} } }
  sprite.properties = function(key, profile) assert(key == 'monitor'); sprite.saved = profile end
  sprite.setPalette = function(self, colors)
    if failPalette then error('Palette failure') end
    self.palette = colors
  end
  sprite.close = function(self) self.closed = true; env.app.sprite = nil end
  created[#created + 1] = sprite
  return sprite
end
local sessionChunk = assert(source:match('(local function sessionProfile.-\nend)\n'))
local newDocument, restoreProfile, currentProfile, resetSession = assert(load(palette .. '\n' .. vice .. '\n' .. paletteFactory .. '\n'
    .. reset .. '\n' .. profile .. '\n' .. sessionChunk .. '\n' .. restore .. '\n' .. create
    .. '\nreturn createC64Document, restoreDocumentProfile, sessionProfile, resetSessionSettings',
    'C64 document creation', 't', env))()
for _, mode in ipairs({ 'Multicolor', 'Hires' }) do
  env.viceSettings, env.bitmapMode = session, 'Existing session'
  env.managedPaletteSprite = previous
  local sprite = newDocument(mode)
  local multi = mode == 'Multicolor'
  assert(sprite.width == (multi and 160 or 320) and sprite.height == 200)
  assert(sprite.pixelRatio.width == (multi and 2 or 1) and sprite.pixelRatio.height == 1)
  assert(sprite.gridBounds.x == 0 and sprite.gridBounds.y == 0)
  assert(sprite.gridBounds.width == (multi and 4 or 8) and sprite.gridBounds.height == 8)
  assert(sprite.grid.show.grid and not previous.grid.show.grid)
  assert(sprite.colorMode == 'indexed' and sprite.transparentColor == 16)
  assert(sprite.cels[1].image.fill == 16 and sprite.palette.size == 17)
  for index = 0, 15 do assert(sprite.palette[index].a == 255) end
  assert(sprite.palette[0].r == 0 and sprite.palette[0].g == 0 and sprite.palette[0].b == 0)
  -- VICE's default red, not Pepto's 0x813338.
  assert(sprite.palette[2].r == 0xaf and sprite.palette[2].g == 0x3c and sprite.palette[2].b == 0x58)
  assert(sprite.palette[16].a == 0)
  assert(sprite.saved.schema == 2 and not sprite.saved.managedPalette)
  -- The pixel ratio, not the profile, says the pixels are double-wide.
  assert(sprite.saved.bitmapMode == mode and sprite.saved.twoToOnePixels == nil)
  assert(sprite.saved.viceBrightness == 100 and sprite.saved.viceContrast == 125 and sprite.saved.viceSaturation == 125)
  assert(sprite.saved.viciiModel == '8565')
  assert(sprite.saved.viceTint == nil and sprite.saved.viceUOnlyDelayLine == nil, 'Only offered VICE settings are saved')
  assert(sprite.saved.brightness == nil and sprite.saved.hanoverBars == nil, 'No Colodore settings are saved')
  assert(sprite.saved.clashCheck == false and sprite.saved.autoRefresh and sprite.saved.cellOutline == false)
  assert(sprite.saved.emulation == 'VICE', 'A new C64 document uses VICE without asking')
  assert(env.app.sprite == sprite and env.previewSprite == previous)
  assert(env.viceSettings == session and session.brightness == 19)
  assert(env.bitmapMode == 'Existing session')
  assert(env.managedPaletteSprite == previous and previous.saved.viceBrightness == 19)
  restoreProfile(sprite, sprite.saved)
  assert(env.emulation == 'VICE')
  assert(env.bitmapMode == mode and env.managedPaletteSprite == nil)
  assert(env.viceSettings.brightness == 100 and env.viceSettings.model == '8565' and env.presentationScale == 2)
end

-- A laced picture: Hires's canvas, pixels, and grid, a Multicolor profile
-- marked laced with Flicker on, which the monitor restores as laced.
env.managedPaletteSprite = previous
local lacedSprite = newDocument('Laced multicolor')
assert(lacedSprite.width == 320 and lacedSprite.height == 200)
assert(lacedSprite.pixelRatio.width == 1 and lacedSprite.pixelRatio.height == 1)
assert(lacedSprite.gridBounds.width == 8 and lacedSprite.gridBounds.height == 8 and lacedSprite.grid.show.grid)
assert(lacedSprite.colorMode == 'indexed' and lacedSprite.transparentColor == 16 and lacedSprite.palette.size == 17)
assert(lacedSprite.saved.bitmapMode == 'Multicolor' and lacedSprite.saved.twoToOnePixels == nil)
assert(lacedSprite.saved.laced == true and lacedSprite.saved.lacedFlicker == true)
assert(lacedSprite.saved.emulation == 'VICE' and not lacedSprite.saved.managedPalette and lacedSprite.saved.clashCheck == false)
assert(env.laced.intent == false and env.managedPaletteSprite == previous, 'Creating leaves the session alone')
restoreProfile(lacedSprite, lacedSprite.saved)
assert(env.laced.intent == true and env.laced.flicker == true and env.bitmapMode == 'Multicolor')
resetSession()
assert(created[1].saved.laced == nil and created[2].saved.laced == nil, 'Multicolor and Hires documents are not laced')

-- A version 1 profile held Colodore's settings: the monitor's own carry over,
-- the calibration starts at VICE's defaults, and a first-revision VIC-II
-- becomes the 6569R1.
local legacy = { schema = 1, managedPalette = true, bitmapMode = 'Hires', presentationScale = 3,
  trueAspect = false, brightness = 19, contrast = 80, saturation = 70, vicIIFirstRevision = true,
  hanoverBars = true, clashCheck = false }
restoreProfile(previous, legacy)
assert(env.bitmapMode == 'Hires' and env.presentationScale == 3 and not env.trueAspect and not env.clashCheck)
assert(env.managedPaletteSprite == previous)
assert(env.viceSettings.brightness == 100 and env.viceSettings.contrast == 125 and env.viceSettings.saturation == 125)
assert(env.viceSettings.model == '6569R1')
legacy.vicIIFirstRevision = false
restoreProfile(previous, legacy)
assert(env.viceSettings.model == '8565')
-- Stored VICE values outside VICE's ranges, or unknown models, fall back to
-- defaults, and settings the monitor no longer offers are ignored.
restoreProfile(previous, { schema = 2, viceBrightness = 150, viceContrast = 250, viceTint = 10, viceGamma = 2.5,
  viceOddLineOffset = 20, viceUOnlyDelayLine = true, viciiModel = '6569x' })
assert(env.viceSettings.brightness == 150 and env.viceSettings.contrast == 125 and env.viceSettings.model == '8565')
assert(env.viceSettings.tint == nil and env.viceSettings.gamma == nil and env.viceSettings.uOnlyDelayLine == nil)
-- The CRT options dialog offers the 6569R1 and the 8565; a stored 6569 restores as the default.
for model, restored in pairs({ ['6569R1'] = '6569R1', ['8565'] = '8565', ['6569'] = '8565' }) do
  restoreProfile(previous, { schema = 2, viciiModel = model })
  assert(env.viceSettings.model == restored, model)
end
-- Profiles from before the emulation choice are VICE's. A MAME profile keeps
-- its pixel aspect and curvature, falls back to square for unknown names, and
-- never manages the palette.
restoreProfile(previous, { schema = 2, managedPalette = true })
assert(env.emulation == 'VICE' and env.managedPaletteSprite == previous)
assert(env.mameSettings.pixelAspect == 'square' and env.mameSettings.curvature == false)
assert(env.mameSettings.brightness == 1 and env.mameSettings.contrast == 1 and env.mameSettings.saturation == 1)
restoreProfile(previous, { schema = 2, emulation = 'MAME', managedPalette = true, mamePixelAspect = 'neo-geo',
  mameCurvature = false, mameBrightness = 1.2, mameContrast = 0.5, mameSaturation = 0 })
assert(env.emulation == 'MAME' and env.managedPaletteSprite == nil)
assert(env.mameSettings.pixelAspect == 'neo-geo' and env.mameSettings.curvature == false)
assert(env.mameSettings.brightness == 1.2 and env.mameSettings.contrast == 0.5 and env.mameSettings.saturation == 0)
-- Unknown presets and color values outside MAME's ranges fall back to the defaults.
-- MAME leaves out the C64's aspect, so a stored one restores as square.
restoreProfile(previous, { schema = 2, emulation = 'MAME', mamePixelAspect = 'c64' })
assert(env.mameSettings.pixelAspect == 'square')
restoreProfile(previous, { schema = 2, emulation = 'MAME', mamePixelAspect = 'cps2', mameBrightness = 0.05,
  mameContrast = 'high', mameSaturation = 4.5 })
assert(env.mameSettings.pixelAspect == 'square' and env.mameSettings.curvature == false)
assert(env.mameSettings.brightness == 1 and env.mameSettings.contrast == 1 and env.mameSettings.saturation == 1)
-- A MAME session saves every MAME setting, and restores them.
local mame = { schema = 2, emulation = 'MAME', mamePixelAspect = 'snes', mameBrightness = 0.8,
  mameContrast = 1.5, mameSaturation = 2 }
for _, curvature in ipairs({ false, true }) do
  mame.mameCurvature = curvature
  restoreProfile(previous, mame)
  local saved = currentProfile(false)
  for key, value in pairs(mame) do assert(saved[key] == value, key) end
end
-- Only a saved opt-in enables Clashes. Starting setup clears the last document's choice.
restoreProfile(previous, { schema = 2, clashCheck = true })
assert(env.clashCheck == true and currentProfile(false).clashCheck == true)
resetSession()
assert(env.clashCheck == false and currentProfile(false).clashCheck == false)
restoreProfile(previous, { schema = 2 })
assert(env.clashCheck == false)
-- Cell outline is off unless a profile turned it on.
restoreProfile(previous, { schema = 2 })
assert(env.cellOutline == false)
restoreProfile(previous, { schema = 2, cellOutline = true })
assert(env.cellOutline == true)
restoreProfile(previous, { schema = 2, emulation = 'Colodore' })
assert(env.emulation == 'VICE')
-- A laced picture saves and restores as laced with its Flicker choice; only VICE
-- splits a laced intent, and setup starts ordinary.
assert(currentProfile(false).laced == nil and currentProfile(false).lacedFlicker == nil, 'Ordinary profiles stay unmarked')
for _, flicker in ipairs({ true, false }) do
  restoreProfile(previous, { schema = 2, laced = true, lacedFlicker = flicker })
  assert(env.laced.intent == true and env.laced.flicker == flicker)
  local saved = currentProfile(false)
  assert(saved.laced == true and saved.lacedFlicker == flicker)
end
restoreProfile(previous, { schema = 2, laced = true })
assert(env.laced.intent == true and env.laced.flicker == true, 'Flicker starts on')
restoreProfile(previous, { schema = 2, emulation = 'MAME', laced = true })
assert(env.laced.intent == false)
restoreProfile(previous, { schema = 2, laced = true })
resetSession()
assert(env.laced.intent == false and env.laced.flicker == true)
local count = #created
assert(not pcall(newDocument, 'Invalid') and #created == count)
env.app.sprite, env.app.layer, env.app.frame = previous, previousLayer, previousFrame
failPalette = true
assert(not pcall(newDocument, 'Hires'))
assert(created[#created].closed)
assert(env.app.sprite == previous and env.app.layer == previousLayer and env.app.frame == previousFrame)

-- The new command must be available before any document is open.
local initSource = assert(source:match('(function init%(plugin%).-)\nfunction exit'))
local commands = {}
env.app.fs = { joinPath = function(...) return table.concat({ ... }, '/') end }
env.app.isUIAvailable = true
env.app.sprite = nil
-- init loads both modules; the helper module tells Windows from the others.
local loadedModules = {}
env.dofile = function(path)
  loadedModules[#loadedModules + 1] = path
  if path:find('crtdisplaykit-helper.lua', 1, true) then return { windows = env.app.os.windows == true } end
  return {}
end
assert(load(initSource, 'command registration', 't', env))()
-- One package holds each system's helper; the extension's preferences keep
-- the VICE program the user chose.
local preferences = {}
local function initialize()
  commands = {}
  env.init({ path = '/extension', preferences = preferences,
    newCommand = function(_, command) commands[command.id] = command end })
end
env.app.os = { windows = true }
initialize()
assert(env.Helper.path == '/extension/bin/windows/crtdisplaykit-jobs.exe', env.Helper.path)
env.app.os = { linux = true }
initialize()
assert(env.Helper.path == '/extension/bin/linux/crtdisplaykit', env.Helper.path)
env.app.os = { macos = true }
initialize()
assert(env.Helper.path == '/extension/bin/macos/crtdisplaykit', env.Helper.path)
assert(env.extensionPreferences == preferences)
assert(loadedModules[#loadedModules - 1] == '/extension/crtdisplaykit-helper.lua'
    and loadedModules[#loadedModules] == '/extension/c64-bitmap.lua')
assert(commands.C64NewDocument.group == 'file_new' and commands.C64NewDocument.onenabled())
-- Every edition imports laced pairs, with or without an open document.
assert(commands.C64ImportLacedPair.group == 'file_import' and commands.C64ImportLacedPair.onenabled())
-- Explicitly opening the monitor for the new tab must release its old binding.
local selected = created[1]
env.app.sprite = selected
env.previewSprite = previous
local closedOld = false
env.dialogs.preview = { close = function() closedOld = true; env.previewSprite = nil end }
env.loadDocumentProfile = function(sprite) return sprite.saved end
env.restoreDocumentProfile = restoreProfile
env.refreshAdvancedPalette = function() end
env.updateManagedDocumentPalette = function() assert(env.managedPaletteSprite == nil) end
env.makeActiveFrameImage = function() return env.previewSprite or env.app.sprite end
env.renderImage = function(factory) assert(closedOld and factory() == selected) end
commands.C64PictureWorkshop.onclick()
assert(closedOld and env.bitmapMode == 'Multicolor')
env.app.isUIAvailable = false
assert(not commands.C64NewDocument.onenabled())
print('New C64 document checks passed: all three presets, opaque black/transparency, independent profiles, restore, version 1 profiles, VIC-II models, emulation, monitor handoff, cleanup, and menu availability.')
