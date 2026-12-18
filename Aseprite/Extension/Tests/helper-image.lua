-- crtdisplaykit-helper.lua's Helper.loadImage reads crtdisplaykit's PAM outputs
-- into Aseprite images itself, so that they stay out of Aseprite's Recent Files,
-- where Image{fromFile} would add every one.
local padding = 0
local environment = setmetatable({
  app = {},
  ColorMode = { RGB = 0, INDEXED = 2 },
  ColorSpace = function(options) return { sRGB = options.sRGB } end,
  ImageSpec = function(options) return options end,
  Image = function(spec)
    assert(not spec.fromFile, 'The reader must not open files through Aseprite')
    local bytesPerPixel = spec.colorMode == 0 and 4 or 1
    return { spec = spec, width = spec.width, height = spec.height, colorMode = spec.colorMode,
      rowStride = spec.width * bytesPerPixel + padding }
  end
}, { __index = _G })
local load = assert(loadfile('Aseprite/Extension/src/crtdisplaykit-helper.lua', 't', environment))().loadImage

local path = os.tmpname()
local function write(data)
  local output = assert(io.open(path, 'wb'))
  output:write(data)
  output:close()
end
local function pam(width, height, depth, kind, samples, maxval)
  return 'P7\nWIDTH ' .. width .. '\nHEIGHT ' .. height .. '\nDEPTH ' .. depth .. '\nMAXVAL ' .. (maxval or 255)
      .. '\nTUPLTYPE ' .. kind .. '\nENDHDR\n' .. samples
end

-- A render is RGBA, which an RGB image holds byte for byte, tagged sRGB as the PNGs were.
local rgba = string.char(0, 0, 0, 255, 255, 255, 255, 255, 136, 57, 50, 255,
                         103, 182, 189, 255, 139, 63, 150, 255, 85, 160, 73, 255)
write(pam(3, 2, 4, 'RGB_ALPHA', rgba))
local image = load(path)
assert(image.width == 3 and image.height == 2 and image.colorMode == 0 and image.bytes == rgba)
assert(image.spec.colorSpace and image.spec.colorSpace.sRGB == true)

-- Indexed output is one canonical index per pixel, 16 for a transparent pixel.
local indices = string.char(0, 15, 16, 6)
write(pam(4, 1, 1, 'GRAYSCALE', indices))
image = load(path)
assert(image.width == 4 and image.height == 1 and image.colorMode == 2 and image.bytes == indices)
assert(image.spec.colorSpace == nil)

-- Rows Aseprite aligns are padded.
padding = 2
write(pam(3, 2, 4, 'RGB_ALPHA', rgba))
image = load(path)
assert(image.bytes == rgba:sub(1, 12) .. '\0\0' .. rgba:sub(13, 24) .. '\0\0')
padding = 0

-- Anything else is an error that names the file, without a Lua location.
local function refuses(data, why)
  if data then write(data) else os.remove(path) end
  local ok, message = pcall(load, path)
  assert(not ok and message == 'crtdisplaykit did not write a readable PAM at ' .. path, why .. ': ' .. tostring(message))
end
refuses(pam(4, 1, 1, 'GRAYSCALE', indices:sub(1, 3)), 'truncated samples')
refuses(pam(4, 1, 1, 'GRAYSCALE', indices .. '\0'), 'trailing bytes')
refuses(pam(4, 1, 1, 'GRAYSCALE', indices, 65535), 'two-byte samples')
refuses(pam(1, 1, 3, 'RGB', '\0\0\0'), 'RGB without alpha')
refuses(pam(0, 1, 1, 'GRAYSCALE', ''), 'empty')
refuses('\137PNG\r\n\26\n', 'a PNG')
refuses(nil, 'a missing file')
os.remove(path)

print('Helper image checks passed: RGBA renders as sRGB images, canonical indices as indexed images, aligned rows, and unreadable or missing outputs refused.')
