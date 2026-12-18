local file = assert(io.open('Aseprite/Extension/src/c64-crt-monitor.lua', 'rb'))
local source = file:read('*a')
file:close()
local implementation = assert(source:match('(local function unprocessedReason.-)\nlocal function unprocessedPreviewImage'))

-- Pixel values are packed RGBA as in Aseprite: alpha in the top byte.
local function rgba(red, green, blue, alpha) return alpha << 24 | blue << 16 | green << 8 | red end
local function image(width, values)
  return { pixels = function()
    local index = 0
    return function()
      index = index + 1
      local value = values[index]
      if value == nil then return nil end
      return setmetatable({ x = (index - 1) % width, y = (index - 1) // width },
        { __call = function() return value end })
    end
  end }
end
local environment = setmetatable({
  app = { pixelColor = { rgbaA = function(value) return value >> 24 & 255 end } }
}, { __index = _G })
local reason = assert(load(implementation .. '\nreturn unprocessedReason', 'unprocessed reason', 't', environment))()

-- Seventeen colors: the count names the whole composite, not the limit.
local values = {}
for index = 0, 16 do values[#values + 1] = rgba(index, 0, 0, 255) end
values[#values + 1] = rgba(0, 0, 0, 255)
assert(reason(nil, image(6, values)) == '17 colors (max 16)')

-- Partial transparency reports the first such pixel in document coordinates.
local partial = { rgba(0, 0, 0, 255), rgba(0, 0, 0, 0), rgba(0, 0, 0, 255),
  rgba(0, 0, 0, 255), rgba(9, 9, 9, 128), rgba(9, 9, 9, 1) }
assert(reason(image(3, partial), nil) == 'partial transparency at 1,1')
assert(reason(image(3, { rgba(0, 0, 0, 255) }), nil) == 'partial transparency')

print('Unprocessed reason checks passed: color count and first partial pixel.')
