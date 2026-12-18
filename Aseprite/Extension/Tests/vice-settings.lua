local file = assert(io.open('Aseprite/Extension/src/c64-crt-monitor.lua', 'rb'))
local source = file:read('*a')
file:close()

-- The VICE configuration the helper reads: VICE's resource integers for the
-- settings in its dialog units, under `crtdisplaykit config`'s keys.
local vice = assert(source:match("(%-%- VICE's display settings in the units.-)\nviceSettings = defaultVICESettings%(%)"))
local env = setmetatable({}, { __index = _G })
local defaults, write = assert(load(vice .. '\nreturn defaultVICESettings, writeVICEConfiguration',
    'VICE settings', 't', env))()

local path = os.tmpname()
local function written(settings)
  assert(write(path, settings))
  local output = assert(io.open(path, 'rb'))
  local text = output:read('*a')
  output:close()
  local values = {}
  for key, value in text:gmatch('"([%w_]+)": ([^,}]+)') do
    values[key] = value:match('^"(.*)"$') or assert(math.tointeger(tonumber(value)), key)
  end
  return values, text
end

local values, text = written(defaults())
assert(text:sub(1, 1) == '{' and text:sub(-2) == '}\n')
local expected = { version = 1, brightness = 1000, contrast = 1250, saturation = 1250, tint = 1000, gamma = 1000,
  blur = 500, scanline_shade = 750, odd_line_offset = 750, odd_line_phase = 1250, delay_line = 'full',
  vicii_model = '8565' }
local count = 0
for key, value in pairs(values) do
  assert(expected[key] == value, key .. ' is ' .. tostring(value))
  count = count + 1
end
assert(count == 12, 'Every key of the default configuration, and no other')

-- The monitor offers the calibration and the VIC-II model only.
local settingNames = {}
for name in pairs(defaults()) do settingNames[#settingNames + 1] = name end
table.sort(settingNames)
assert(table.concat(settingNames, ' ') == 'brightness contrast model saturation')

-- Values between resource steps round to the nearer, as CRTDisplayKit's do,
-- and VICE's other settings keep their defaults.
local settings = defaults()
settings.brightness, settings.contrast, settings.saturation, settings.model = 133.36, 0.04, 199.95, '6569R1'
values = written(settings)
assert(values.brightness == 1334 and values.contrast == 0 and values.saturation == 2000)
assert(values.vicii_model == '6569r1' and values.delay_line == 'full' and values.tint == 1000)
assert(values.gamma == 1000 and values.blur == 500 and values.scanline_shade == 750 and values.odd_line_offset == 750)
settings = defaults()
settings.brightness, settings.contrast, settings.saturation = 0, 200, 0
values = written(settings)
assert(values.brightness == 0 and values.contrast == 2000 and values.saturation == 0, 'Range ends stay in range')
os.remove(path)
assert(defaults() ~= defaults(), 'Each session gets its own settings table')

-- Unprocessed previews take VICE's window size, so revealing a reference
-- keeps the monitor's size.
local preview = assert(source:match("(%-%- VICE's PAL pixel aspect.-)\nshowAboutDialog = function"))
local previewEnv = setmetatable({ Image = function(image)
  local copy = { width = image.width, height = image.height }
  function copy:resize(options)
    assert(options.method == 'nearest')
    self.width, self.height = options.width, options.height
  end
  return copy
end }, { __index = _G })
local unprocessed = assert(load(preview .. '\nreturn unprocessedPreviewImage', 'preview', 't', previewEnv))()
for _, case in ipairs({
  { 320, 200, 2, true, 600, 400 }, { 320, 200, 3, true, 900, 600 },
  { 320, 200, 2, false, 640, 400 }, { 320, 200, 3, false, 960, 600 },
  { 384, 272, 2, true, 720, 544 }, { 160, 200, 2, true, 300, 400 },
}) do
  previewEnv.presentationScale, previewEnv.trueAspect = case[3], case[4]
  local image = unprocessed({ width = case[1], height = case[2] })
  assert(image.width == case[5] and image.height == case[6],
      string.format('%dx%d at %dx: %dx%d', case[1], case[2], case[3], image.width, image.height))
end

print('VICE settings checks passed: default configuration, offered settings, resource rounding, model, range ends, and VICE window sizes.')
