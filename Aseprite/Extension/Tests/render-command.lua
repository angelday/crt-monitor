local file = assert(io.open('Aseprite/Extension/src/c64-crt-monitor.lua', 'rb'))
local source = file:read('*a')
file:close()
-- runRender takes the helper's --render arguments from helperRenderArguments,
-- which CRT Monitor Native's Export shares.
local implementation = assert(source:match('(local function helperRenderArguments%(.-\nend)\n')) .. '\n'
    .. assert(source:match('(local function runRender%(.-\nend)\n'))
local commands, alerts, reports, shown, missing, inputWidth, printed = {}, {}, {}, nil, {}, nil, {}
local helperSucceeds, helperErrors = true, {}
local environment = setmetatable({
  bitmapMode = 'Multicolor', clashCheck = true, renderSequence = 0, presentationScale = 2, trueAspect = true,
  viceSettings = {},
  previewSprite = { pixelRatio = { width = 2, height = 1 } },
  bitmapCanvasMismatch = function() return false end,
  app = { fs = { tempPath = '/tmp', joinPath = function(a, b) return a .. '/' .. b end,
    isFile = function(path) return not missing[path] end },
    alert = function(options) alerts[#alerts + 1] = options.text end },
  writeVICEConfiguration = function() return true end,
  removeTemporaryFiles = function() end,
  renderSuperseded = function() return false end,
  Helper = {
    path = '/crtdisplaykit',
    run = function(list) commands[#commands + 1] = list; return helperSucceeds, helperErrors end,
    loadImage = function(path) return path:find('-indexed.pam', 1, true) and 'indexed' or 'rendered' end
  },
  C64Bitmap = {
    pictureFromImage = function(image) return { width = inputWidth, height = 200, image = image } end,
    multicolorReport = function(picture, pixelWidth)
      reports[#reports + 1] = { 'multicolor', pixelWidth, picture.image }
      return { version = 1, width = inputWidth, height = 200, background_index = 0, clashes = {} }
    end,
    bitmapReport = function(picture, pixelWidth)
      reports[#reports + 1] = { 'bitmap', pixelWidth, picture.image }
      return 'bitmap report'
    end
  },
  hiresClashReport = function(report, width) return { evidence = report, width = width } end,
  showRenderedImage = function(...) shown = { ... } end,
  print = function(line) printed[#printed + 1] = line end
}, { __index = _G })
local colors = assert(source:match('(local mameColors = {.-\n})'))
local render = assert(load(colors .. '\n' .. implementation .. '\nreturn runRender', 'render command', 't', environment))()
local function image(width)
  inputWidth = width
  return { width = width, height = 200, saveAs = function() end }
end
local function same(actual, expected)
  if #actual ~= #expected then return false end
  for index, value in ipairs(expected) do
    if actual[index] ~= value then return false end
  end
  return true
end
local function show(list) return "{ " .. table.concat(list, ", ") .. " }" end
local function paths(sequence)
  local stem = '/tmp/c64-crt-monitor-stem-' .. sequence
  return stem .. '-input.png', stem .. '-output.pam', stem .. '-indexed.pam', stem .. '-vice.json'
end

-- With Clashes on, crtdisplaykit renders and then writes the same input's
-- canonical indices, which c64-bitmap.lua checks.
render(image(160), 'frame', 'stem', nil, nil, false)
local input, output, indexed, configuration = paths(1)
assert(#commands[1] == 2)
assert(same(commands[1][1], { '--render', '2x', '--config', configuration, input, output }), show(commands[1][1]))
assert(same(commands[1][2], { input, indexed }), show(commands[1][2]))
assert(reports[1][1] == 'multicolor' and reports[1][2] == 1 and reports[1][3] == 'indexed')
assert(shown[2] == 160 and shown[4] == 'rendered' and shown[8].background_index == 0)

-- Hires checks native 8x8 cells; square pixels stay with the render.
environment.bitmapMode, environment.trueAspect = 'Hires', false
render(image(320), 'frame', 'stem', nil, nil, false)
input, output, indexed, configuration = paths(2)
assert(same(commands[2][1], { '--render', '2x', '--config', configuration, '--square-pixels', input, output }),
    show(commands[2][1]))
assert(same(commands[2][2], { input, indexed }), show(commands[2][2]))
assert(reports[2][1] == 'bitmap' and reports[2][2] == 2 and shown[8].evidence == 'bitmap report' and shown[8].width == 320)
assert(#alerts == 0 and shown[2] == 320)

-- With Clashes off, only the render runs.
environment.clashCheck = false
render(image(320), 'frame', 'stem', nil, nil, false)
assert(#commands == 3 and #commands[3] == 1 and #reports == 2 and shown[8] == nil)
assert(#alerts == 0)

-- A missing helper is named before anything runs.
environment.clashCheck = true
missing['/crtdisplaykit'] = true
assert(render(image(320), 'frame', 'stem', nil, nil, false) == false)
assert(#commands == 3 and alerts[1] == 'The crtdisplaykit executable does not exist.')

-- A failed render prints the helper's error lines, which Windows collects,
-- for the alert's pointer to the console.
missing['/crtdisplaykit'] = nil
helperSucceeds, helperErrors = false, { 'error: could not decode PNG at x' }
shown = nil
render(image(320), 'frame', 'stem', nil, nil, false)
assert(#commands == 4 and shown == nil and printed[#printed] == 'crtdisplaykit: error: could not decode PNG at x')
assert(alerts[2] == 'crtdisplaykit did not produce a render. Check the Aseprite console for command output.',
    alerts[2])
helperSucceeds, helperErrors = true, {}

-- MAME draws its own colors through CRT-Geom Deluxe at the chosen pixel aspect,
-- with no VICE configuration and no clash report, even with Clashes on.
local configurations = 0
environment.writeVICEConfiguration = function() configurations = configurations + 1; return true end
environment.emulation, environment.clashCheck, environment.trueAspect = 'MAME', true, false
environment.mameSettings = { pixelAspect = 'neo-geo', curvature = true, brightness = 1, contrast = 1, saturation = 1 }
render(image(320), 'frame', 'stem', nil, nil, false)
input, output = paths(5)
assert(#commands[5] == 1 and same(commands[5][1],
    { '--render', '2x', '--renderer', 'crt-geom-deluxe', '--full-color', '--pixel-aspect', 'neo-geo', '--curvature',
      input, output }),
    show(commands[5][1]))
assert(configurations == 0 and shown[8] == nil, 'No VICE configuration or clash analysis')
-- Exercise the extension's actual defaults on a fresh MAME render.
local defaults = assert(source:match('(local function defaultMAMESettings%(%).-\nend)\n'))
environment.mameSettings = assert(load(defaults .. '\nreturn defaultMAMESettings()'))()
environment.presentationScale = 3
render(image(320), 'frame', 'stem', nil, nil, false)
input, output = paths(6)
assert(same(commands[6][1], { '--render', '3x', '--renderer', 'crt-geom-deluxe', '--full-color', '--pixel-aspect',
    'square', '--no-curvature', input, output }), show(commands[6][1]))
-- MAME's color sliders pass only when they change the colors, in MAME's units.
environment.mameSettings = { pixelAspect = 'square', curvature = true, brightness = 1.2, contrast = 1, saturation = 0 }
render(image(320), 'frame', 'stem', nil, nil, false)
input, output = paths(7)
assert(same(commands[7][1], { '--render', '3x', '--renderer', 'crt-geom-deluxe', '--full-color', '--pixel-aspect',
    'square', '--curvature', '--crt-geom-deluxe-saturation', '0.00', '--crt-geom-deluxe-brightness', '1.20', input,
    output }),
    show(commands[7][1]))
assert(#alerts == 2 and #reports == 2)
print('Render command checks passed: crtdisplaykit renders and writes the same input\'s indices for c64-bitmap.lua, a missing helper is named, a failed render prints the helper\'s errors, and MAME renders its own colors with its color sliders.')
