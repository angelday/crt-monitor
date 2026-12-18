-- Laced pictures: the split is the exact inverse of CRTDisplayKit's
-- reconstructIntent, alignment picks the unshifted phase as DisplayKit does,
-- and the blend averages in linear light.
local file = assert(io.open('Aseprite/Extension/src/c64-crt-monitor.lua', 'rb'))
local source = file:read('*a')
file:close()
local implementation = assert(source:match(
    "(%-%- CRTDisplayKit's C64RelatedPhasePreparation%.evenColumnPairingBias.-)\n%-%- What the monitor and 2x Detail draw"))

-- Enough of Aseprite's Image for the laced helpers: a copy or blank image of
-- a spec, pixels() in row order, getPixel, and drawPixel.
local function newImage(width, height, values)
  local image = { width = width, height = height, values = {} }
  image.spec = { width = width, height = height }
  for index = 1, width * height do image.values[index] = values and values[index] or 0 end
  function image:getPixel(x, y) return self.values[y * self.width + x + 1] end
  function image:drawPixel(x, y, value) self.values[y * self.width + x + 1] = value end
  function image:pixels()
    local index = 0
    return function()
      index = index + 1
      if index > self.width * self.height then return nil end
      local position = index
      return setmetatable({ x = (position - 1) % self.width, y = (position - 1) // self.width }, {
        __call = function(_, value)
          if value == nil then return self.values[position] end
          self.values[position] = value
        end
      })
    end
  end
  return image
end
local function Image(other)
  if other.values then return newImage(other.width, other.height, other.values) end
  return newImage(other.width, other.height)
end

local laced = {}
local environment = setmetatable({ Image = Image, laced = laced }, { __index = _G })
assert(load(implementation, 'laced pairs', 't', environment))()
local pairingBias, evenColumnPhase, reconstruct, split, mixLookup, blend =
    laced.pairingBias, laced.evenColumnPhase, laced.reconstruct, laced.split, laced.mixLookup, laced.blend

local function same(first, second)
  if first.width ~= second.width or first.height ~= second.height then return false end
  for index = 1, first.width * first.height do
    if first.values[index] ~= second.values[index] then return false end
  end
  return true
end

-- Splitting then reconstructing gives every intent back, at even and odd widths.
for _, width in ipairs({ 8, 9, 320, 321 }) do
  local values = {}
  for index = 1, width * 3 do values[index] = (index * 7919) % 16 end
  local intent = newImage(width, 3, values)
  local even, odd = split(intent)
  assert(same(reconstruct(even, odd), intent), 'Round trip at width ' .. width)
  -- Each phase is double-wide pixels: the even phase pairs (2k, 2k + 1), the
  -- odd phase (2k + 1, 2k + 2), one pixel to the right.
  for y = 0, 2 do
    for x = 0, width - 2, 2 do assert(even:getPixel(x, y) == even:getPixel(x + 1, y)) end
    for x = 1, width - 2, 2 do assert(odd:getPixel(x, y) == odd:getPixel(x + 1, y)) end
    assert(odd:getPixel(0, y) == intent:getPixel(0, y), 'Column 0 repeats the intent')
  end
end

-- A real pair: the unshifted phase scores the higher bias and owns the even
-- columns, whichever order the phases come in.
local intentValues = {}
for index = 1, 64 * 4 do intentValues[index] = (index * 31 + index // 3) % 16 end
local unshifted, shifted = split(newImage(64, 4, intentValues))
assert(pairingBias(unshifted) > 0.5 and pairingBias(shifted) < -0.5)
assert(evenColumnPhase(unshifted, shifted) == 1 and evenColumnPhase(shifted, unshifted) == 2)
-- Inconclusive alignment keeps DisplayKit's convention: the second owns even columns.
local flat = newImage(8, 2)
assert(evenColumnPhase(flat, flat) == 2)

-- Linear-light averages: equal channels stay, black and white meet at 188,
-- not at the 128 an sRGB average gives.
local mix = mixLookup()
for value = 0, 255 do assert(mix[value * 256 + value] == value) end
assert(mix[0 * 256 + 255] == 188 and mix[255 * 256 + 0] == 188, tostring(mix[255]))
local function rgba(r, g, b, a) return r | (g << 8) | (b << 16) | (a << 24) end
local first = newImage(2, 1, { rgba(0, 0, 0, 255), rgba(10, 20, 30, 255) })
local second = newImage(2, 1, { rgba(255, 255, 255, 255), rgba(10, 20, 30, 255) })
local preview = { phases = { first, second } }
local blended = blend(preview)
assert(blended.values[1] == rgba(188, 188, 188, 255) and blended.values[2] == rgba(10, 20, 30, 255))
assert(blend(preview) == blended, 'The blend is made once per render')
assert(first.values[1] == rgba(0, 0, 0, 255), 'Blending leaves the phases unchanged')

-- Export names the phases after the chosen file, less any -lace1 or -lace2
-- already on it, and saves the current frame's split in the document's colors.
local exportImplementation = assert(source:match("(%-%- Export's names for a laced picture's phases.-)\nlocal function opaqueRenderCopy"))
local capture = {}
environment.makeActiveFrameImage = function() return table.unpack(capture, 1, 4) end
environment.app = { fs = {
  filePath = function(path) return path:match('^(.*)/[^/]*$') or '' end,
  fileTitle = function(path) return (path:match('([^/]*)$'):gsub('%.[^.]*$', '')) end,
  joinPath = function(folder, name) return folder == '' and name or folder .. '/' .. name end
} }
assert(load(exportImplementation, 'laced export', 't', environment))()
for chosen, expected in pairs({
  ['/art/flimbo.png'] = '/art/flimbo', ['/art/flimbo-lace1.png'] = '/art/flimbo',
  ['/art/flimbo-lace2.png'] = '/art/flimbo', ['/art/flimbo'] = '/art/flimbo',
  ['/art/a-lace1-lace1.png'] = '/art/a-lace1', ['/art/lace2.png'] = '/art/lace2'
}) do
  local first, second = laced.phasePaths(chosen)
  assert(first == expected .. '-lace1.png' and second == expected .. '-lace2.png', chosen .. ' -> ' .. first)
end

local saves = {}
local function savingImage(width, height, values)
  local image = newImage(width, height, values)
  function image:saveAs(target)
    if type(target) == 'table' then
      saves[#saves + 1] = { image = self, filename = target.filename, palette = target.palette }
    else
      saves[#saves + 1] = { image = self, filename = target }
    end
  end
  return image
end
environment.Image = function(other) return savingImage(other.width, other.height, other.values) end
local frame = savingImage(6, 2, { 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12 })
local expectedEven, expectedOdd = split(frame)
local palette = { name = 'canonical' }
capture = { frame, 'Frame 1', palette, false }
assert(laced.savePhases('/out/a-lace1.png', '/out/a-lace2.png') == true)
assert(#saves == 2 and saves[1].filename == '/out/a-lace1.png' and saves[2].filename == '/out/a-lace2.png')
assert(saves[1].palette == palette and saves[2].palette == palette, 'An indexed frame keeps its palette')
assert(same(saves[1].image, expectedEven) and same(saves[2].image, expectedOdd), 'Phase 1 is the unshifted phase')
saves = {}
capture = { frame, 'Frame 1', nil, false }
assert(laced.savePhases('/out/a-lace1.png', '/out/a-lace2.png') and #saves == 2 and saves[1].palette == nil)
-- Nothing is written for a frame outside the C64 limits, or a failed capture.
saves = {}
capture = { frame, 'Frame 1', nil, '17 colors (max 16)' }
local saved, reason = laced.savePhases('/out/a-lace1.png', '/out/a-lace2.png')
assert(not saved and reason == 'Phases not saved: 17 colors (max 16).' and #saves == 0)
capture = { frame, 'Frame 1', nil, true }
saved, reason = laced.savePhases('/out/a-lace1.png', '/out/a-lace2.png')
assert(not saved and reason:find('16 colors', 1, true) and #saves == 0)
capture = {}
assert(not laced.savePhases('/out/a-lace1.png', '/out/a-lace2.png') and #saves == 0)
environment.Image = function(other)
  local image = savingImage(other.width, other.height, other.values)
  image.saveAs = function() error('disk full', 0) end
  return image
end
capture = { frame, 'Frame 1', nil, false }
saved, reason = laced.savePhases('/out/a-lace1.png', '/out/a-lace2.png')
assert(not saved and reason == 'Could not save the phases: disk full', reason)

print('Laced pair checks passed: split and reconstruct round trip, double-wide phases, DisplayKit alignment, the linear-light blend, and phase export names and saving.')
