-- Laced pictures in the native live view: live only when the Aseprite's view
-- plays them, CRTMonitor.laced, with the settings that tell the view so, and
-- Export writes the blend of the helper's renders of both phases.
local file = assert(io.open('Aseprite/Extension/src/crt-monitor.lua', 'rb'))
local source = file:read('*a')
file:close()
local function extract(pattern)
  return (assert(source:match(pattern), pattern))
end
local implementation = table.concat({
  extract('(function live%.eligible%(.-\nend)\n'),
  extract('(function live%.options%(.-\nend)\n'),
  extract('(function live%.viceOptions%(.-\nend)\n'),
  extract('(function live%.helperRender%(.-\nend)\n')
}, '\n')

local laced = { intent = false, flicker = true }
local live = { annotationLayerIds = function() return { 7 } end }
local saved, commands, loaded, removed, alerts = {}, nil, {}, {}, {}
local helperSucceeds = true
local environment = setmetatable({
  live = live, laced = laced, emulation = 'VICE', trueAspect = true, renderScale = 2,
  ColorMode = { INDEXED = 'indexed', RGB = 'rgb' },
  viceSettings = { model = '8565', saturation = 1.25 },
  viceRanges = { saturation = { offset = 0, scale = 1000 } },
  mameSettings = { pixelAspect = 'c64', curvature = true, brightness = 1 },
  mameColors = { { name = 'brightness' } },
  renderSequence = 0,
  renderInProgress = false,
  app = {
    fs = {
      tempPath = '/tmp',
      joinPath = function(...) return table.concat({ ... }, '/') end,
      isFile = function(path) return helperSucceeds and path:match('%.pam$') ~= nil end
    },
    alert = function(options) alerts[#alerts + 1] = options.text end
  },
  removeTemporaryFiles = function(...)
    for index = 1, select('#', ...) do removed[select(index, ...)] = true end
  end,
  writeVICEConfiguration = function() return true end,
  helperRenderArguments = function(configurationPath)
    return { '--render', '2x', '--config', configurationPath }
  end,
  Helper = {
    run = function(list)
      commands = list
      return helperSucceeds, { 'helper failed' }
    end,
    loadImage = function(path)
      loaded[#loaded + 1] = path
      return { path = path }
    end
  },
  print = function() end
}, { __index = _G })
assert(load(implementation, 'live laced', 't', environment))()

-- A picture's own image: saveAs records what was saved where.
local function picture(name)
  return { name = name, saveAs = function(self, path) saved[path] = self.name end }
end
laced.split = function(intent)
  assert(intent.name == 'intent', 'The intent is split')
  return picture('even'), picture('odd')
end
laced.blend = function(preview)
  return { blend = { preview.phases[1].path, preview.phases[2].path } }
end

local sprite = { layers = {}, colorMode = 'indexed' }

-- Eligibility: CRTMonitor version 1 makes the active frame live; a laced VICE
-- picture also needs CRTMonitor.laced. MAME has no laced pictures.
assert(not live.eligible(sprite, 1), 'Stock Aseprite is never live')
environment.CRTMonitor = { version = 2 }
assert(not live.eligible(sprite, 1), 'Another API version is never live')
environment.CRTMonitor = { version = 1 }
assert(live.eligible(sprite, 1), 'Version 1 makes an ordinary picture live')
assert(not live.eligible(nil, 1) and not live.eligible(sprite, nil), 'A live render needs its document and frame')
laced.intent = true
assert(not live.eligible(sprite, 1), 'A laced picture needs CRTMonitor.laced')
environment.CRTMonitor.laced = true
assert(live.eligible(sprite, 1), 'CRTMonitor.laced makes a laced picture live')
environment.CRTMonitor.laced = nil
environment.emulation = 'MAME'
assert(live.eligible(sprite, 1), 'MAME renders a laced document as one picture')

-- Options: a laced VICE picture tells the view to split it and how to show it.
local options = live.options(sprite, false)
assert(options.laced == nil and options.lacedFlicker == nil and options.mame, 'MAME sends no laced settings')
assert(options.scale == 2, 'The live view renders at 2x')
environment.emulation = 'VICE'
options = live.options(sprite, false)
assert(options.laced == true and options.lacedFlicker == true, 'A flickering laced picture')
assert(options.vice.model == '8565' and options.vice.saturation == 1250 and options.exclude[1] == 7)
laced.flicker = false
options = live.options(sprite, false)
assert(options.laced == true and options.lacedFlicker == false, 'A blended laced picture')
laced.intent = false
options = live.options(sprite, false)
assert(options.laced == nil and options.lacedFlicker == nil, 'An ordinary picture sends no laced settings')

-- Export: an ordinary live render is one helper render.
live.current = { options = live.options(sprite, false) }
local exported = live.helperRender(picture('intent'))
assert(#commands == 1 and saved[commands[1][5]] == 'intent', 'One render of the source')
assert(exported.path == commands[1][6] and not environment.renderInProgress)

-- A laced live render exports the blend of the helper's renders of both
-- phases, split as the view splits them, in one Helper.run call.
laced.intent, laced.flicker = true, true
live.current = { options = live.options(sprite, false) }
saved, loaded = {}, {}
exported = live.helperRender(picture('intent'))
assert(#commands == 2, 'Both phases render in one call')
for index, name in ipairs({ 'even', 'odd' }) do
  local command = commands[index]
  assert(command[1] == '--render' and command[2] == '2x' and saved[command[5]] == name, name .. ' phase input')
end
assert(exported.blend and exported.blend[1] == commands[1][6] and exported.blend[2] == commands[2][6],
    'Export writes the blend of the two renders')
for _, command in ipairs(commands) do
  assert(removed[command[5]] and removed[command[6]], 'Temporary files are removed')
end

-- A failed render tells the user and exports nothing.
helperSucceeds = false
assert(live.helperRender(picture('intent')) == nil and #alerts == 1, 'A failed phase render stops Export')
assert(not environment.renderInProgress)
print('Live laced checks passed: laced pictures are live only with CRTMonitor.laced, the view gets laced and lacedFlicker, and Export blends the helper\'s phase renders.')
