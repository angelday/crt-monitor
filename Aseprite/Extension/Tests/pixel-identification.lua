local file = assert(io.open('Aseprite/Extension/src/c64-crt-monitor.lua', 'rb'))
local source = file:read('*a')
file:close()
local pixelColor = assert(source:match('(local function sourcePixelColor.-)\nidentifyPixels = function'))
local implementation = assert(source:match('(identifyPixels = function.-\nend)\n'))
local env = setmetatable({
  ColorMode = { RGB = 'rgb', GRAY = 'gray', INDEXED = 'indexed' },
  app = { pixelColor = {
    rgbaR = function(value) return value[1] end, rgbaG = function(value) return value[2] end,
    rgbaB = function(value) return value[3] end, rgbaA = function(value) return value[4] end
  } },
  isAnnotationLayer = function(layer) return layer.annotation == true end
}, { __index = _G })
local identify = assert(load('local identifyPixels\n' .. pixelColor .. '\n' .. implementation .. '\nreturn identifyPixels',
    'pixel identification', 't', env))()

-- An RGB cel one pixel high, at x in frame 1.
local function image(colors)
  return { colorMode = 'rgb', pixels = function()
    local index = 0
    return function()
      index = index + 1
      local color = colors[index]
      if color then
        return setmetatable({ x = index - 1, y = 0 }, { __call = function() return color end })
      end
    end
  end }
end
local function layer(colors, options)
  options = options or {}
  local result = { isImage = true, isVisible = true,
    cels = { [options.frame or 1] = { image = image(colors), position = { x = options.x or 0, y = 0 } } } }
  for key, value in pairs(options) do result[key] = value end
  result.cel = function(self, frameNumber) return self.cels[frameNumber] end
  return result
end
local function opaque(count, start)
  local colors = {}
  for index = 1, count do colors[index] = { (start or 0) + index, 0, 0, 255 } end
  return colors
end
local clear = { 0, 0, 0, 0 }
-- Layers bottom to top, as Aseprite lists them, on a 100x10 canvas.
local function sprite(layers) return { layers = layers, palettes = {}, width = 100, height = 10 } end

assert(identify(nil, 1) == nil)
-- An empty frame, or one that is fully transparent, suggests nothing.
assert(identify(sprite({}), 1) == nil)
assert(identify(sprite({ layer({ { 9, 9, 9, 0 } }) }), 1) == nil)

-- Sixteen colors across layers side by side, with transparency and repeats, read as C64 art.
local result = identify(sprite({ layer(opaque(10)), layer(opaque(6, 10), { x = 10 }),
  layer({ { 1, 0, 0, 255 }, clear }, { x = 16 }) }), 1)
assert(result.kind == 'C64' and result.colors == 16, result.kind)
assert(identify(sprite({ layer(opaque(1)) }), 1).colors == 1)

-- A seventeenth color that shows, or one partially transparent pixel, reads as arcade art.
result = identify(sprite({ layer(opaque(16)), layer(opaque(1, 100), { x = 16 }) }), 1)
assert(result.kind == 'Arcade' and result.reason == 'over 16 colors')
result = identify(sprite({ layer(opaque(3)), layer({ { 5, 5, 5, 128 } }, { x = 3 }) }), 1)
assert(result.kind == 'Arcade' and result.reason == 'partial transparency')

-- Only the pixels that show count: a high-color layer fully covered by C64
-- art above it does not, and shows again where the art above is transparent.
local many = opaque(40, 50)
result = identify(sprite({ layer(many), layer(opaque(40)) }), 1)
assert(result.kind == 'Arcade', 'forty distinct colors on top')
local c64 = {}
for index = 1, 40 do c64[index] = { index % 4, 0, 0, 255 } end
result = identify(sprite({ layer(many), layer(c64) }), 1)
assert(result.kind == 'C64' and result.colors == 4)
c64[40] = clear
result = identify(sprite({ layer(many), layer(c64) }), 1)
assert(result.kind == 'C64' and result.colors == 5, 'one pixel of the layer below shows')
-- Partial transparency under an opaque pixel does not show.
result = identify(sprite({ layer({ { 5, 5, 5, 128 } }), layer(opaque(1)) }), 1)
assert(result.kind == 'C64' and result.colors == 1)
-- Pixels outside the canvas do not show.
result = identify(sprite({ layer(opaque(1)), layer(many, { x = 100 }), layer(many, { x = -40 }) }), 1)
assert(result.kind == 'C64' and result.colors == 1)

-- Hidden layers, layers in hidden groups, references, annotations, tilemaps,
-- and other frames do not count.
result = identify(sprite({
  layer(opaque(4), { x = 50 }),
  layer(many, { isVisible = false }),
  { isGroup = true, isVisible = false, layers = { layer(many) } },
  layer(many, { isReference = true }),
  layer(many, { annotation = true }),
  layer(many, { isTilemap = true }),
  layer(many, { frame = 2 })
}), 1)
assert(result.kind == 'C64' and result.colors == 4)
-- A visible group's layers do.
result = identify(sprite({ layer(opaque(4), { x = 50 }), { isGroup = true, isVisible = true, layers = { layer(many) } } }), 1)
assert(result.kind == 'Arcade')
print('Pixel identification checks passed: empty frames, the 16-color limit, partial transparency, only pixels that show, and the layers that count.')
