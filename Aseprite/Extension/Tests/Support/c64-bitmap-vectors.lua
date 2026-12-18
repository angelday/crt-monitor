-- Reads Aseprite/Extension/Tests/Vectors/c64-bitmap.json, which the C64Bitmap
-- module's BitmapLuaVectorTests writes, and checks c64-bitmap.lua against it. The
-- plain Lua test and the Aseprite check share it.

local Vectors = {}

-- Aseprite's json module returns arrays as userdata, and plain Lua has none.
function Vectors.decodeJSON(text)
  local position = 1
  local escapes = { ['"'] = '"', ['\\'] = '\\', ['/'] = '/', b = '\b', f = '\f', n = '\n', r = '\r', t = '\t' }
  local function fail(message) error('JSON: ' .. message .. ' at byte ' .. position, 0) end
  local function skip() position = text:find('[^ \t\r\n]', position) or #text + 1 end
  local value
  local function list(closing, read)
    position = position + 1
    skip()
    if text:sub(position, position) == closing then
      position = position + 1
      return
    end
    while true do
      read()
      skip()
      local separator = text:sub(position, position)
      position = position + 1
      if separator == closing then return end
      if separator ~= ',' then fail("expected ',' or '" .. closing .. "'") end
    end
  end
  value = function()
    skip()
    local first = text:sub(position, position)
    if first == '{' then
      local object = {}
      list('}', function()
        skip()
        if text:sub(position, position) ~= '"' then fail('expected a key') end
        local key = value()
        skip()
        if text:sub(position, position) ~= ':' then fail("expected ':'") end
        position = position + 1
        object[key] = value()
      end)
      return object
    elseif first == '[' then
      local array = {}
      list(']', function() array[#array + 1] = value() end)
      return array
    elseif first == '"' then
      local parts, index = {}, position + 1
      while true do
        local stop = text:find('["\\]', index) or fail('unterminated string')
        parts[#parts + 1] = text:sub(index, stop - 1)
        if text:sub(stop, stop) == '"' then
          position = stop + 1
          return table.concat(parts)
        end
        local escape = text:sub(stop + 1, stop + 1)
        if escape == 'u' then
          parts[#parts + 1] = utf8.char(tonumber(text:sub(stop + 2, stop + 5), 16))
          index = stop + 6
        else
          parts[#parts + 1] = escapes[escape] or fail('unknown escape')
          index = stop + 2
        end
      end
    elseif text:find('^true', position) then
      position = position + 4
      return true
    elseif text:find('^false', position) then
      position = position + 5
      return false
    elseif text:find('^null', position) then
      position = position + 4
      return nil
    end
    local number = text:match('^-?%d+%.?%d*[eE]?[-+]?%d*', position) or fail('unexpected character')
    position = position + #number
    return math.tointeger(tonumber(number)) or tonumber(number)
  end
  local result = value()
  skip()
  if position <= #text then fail('trailing characters') end
  return result
end

function Vectors.load(path)
  local file = assert(io.open(path, 'rb'))
  local text = file:read('a')
  file:close()
  local vectors = Vectors.decodeJSON(text)
  assert(vectors.version == 1, 'unknown vector version')
  return vectors
end

-- One hexadecimal digit per pixel, row by row.
function Vectors.picture(entry)
  local indices, hex = {}, entry.indices
  assert(#hex == entry.width * entry.height, 'picture size')
  for offset = 1, #hex do indices[offset] = tonumber(hex:sub(offset, offset), 16) end
  return { width = entry.width, height = entry.height, indices = indices }
end

-- A full-screen PRG picture: a named picture, optionally doubled to paired pixels and
-- cut to fewer rows, with its x, y, index patches.
function Vectors.prgPicture(vectors, case)
  local base = Vectors.picture(vectors.pictures[case.picture])
  local width, height, indices = base.width, base.height, base.indices
  if case.doubled then
    local doubled = {}
    for offset, index in ipairs(indices) do
      doubled[offset * 2 - 1], doubled[offset * 2] = index, index
    end
    width, indices = width * 2, doubled
  end
  if case.rows then
    height, indices = case.rows, table.move(indices, 1, case.rows * width, 1, {})
  end
  local patches = case.patches
  for patch = 1, #patches, 3 do
    indices[patches[patch + 1] * width + patches[patch] + 1] = patches[patch + 2]
  end
  return { width = width, height = height, indices = indices }
end

local crcTable = {}
for byte = 0, 255 do
  local crc = byte
  for _ = 1, 8 do crc = crc & 1 == 1 and (crc >> 1 ~ 0xedb88320) or crc >> 1 end
  crcTable[byte] = crc
end

-- CRC-32 of a string or an array of bytes.
function Vectors.crc32(bytes)
  local crc = 0xffffffff
  if type(bytes) == 'string' then
    for offset = 1, #bytes do crc = crcTable[(crc ~ bytes:byte(offset)) & 0xff] ~ crc >> 8 end
  else
    for _, byte in ipairs(bytes) do crc = crcTable[(crc ~ byte) & 0xff] ~ crc >> 8 end
  end
  return crc ~ 0xffffffff
end

-- Whether two decoded reports hold the same values, and where they first differ.
function Vectors.same(actual, expected, path)
  path = path or 'report'
  if type(expected) ~= 'table' or type(actual) ~= 'table' then
    if actual == expected then return true end
    return false, path .. ' is ' .. tostring(actual) .. ', expected ' .. tostring(expected)
  end
  for key, value in pairs(expected) do
    local same, where = Vectors.same(actual[key], value, path .. '.' .. tostring(key))
    if not same then return false, where end
  end
  for key in pairs(actual) do
    if expected[key] == nil then return false, path .. '.' .. tostring(key) .. ' is not expected' end
  end
  return true
end

-- Runs every vector through the module. pictureFor(label, picture) may return the
-- picture as it comes back from crtdisplaykit's indexed PNG.
function Vectors.check(C64Bitmap, vectors, pictureFor)
  pictureFor = pictureFor or function(_, picture) return picture end
  local checks = 0
  local function expect(actual, expected, label)
    local same, where = Vectors.same(actual, expected)
    assert(same, label .. ': ' .. tostring(where))
    checks = checks + 1
  end
  for number, case in ipairs(vectors.analysis_cases) do
    local picture = pictureFor('analysis-' .. number, Vectors.picture(case.picture))
    for _, reports in ipairs(case.reports) do
      local label = case.name .. ', pixel width ' .. reports.pixel_width
      expect(C64Bitmap.bitmapReport(picture, reports.pixel_width), reports.bitmap_report, label .. ', bitmap report')
      expect(C64Bitmap.multicolorReport(picture, reports.pixel_width), reports.multicolor_report,
          label .. ', multicolor report')
    end
  end
  for number, case in ipairs(vectors.prg_cases) do
    local picture = pictureFor('prg-' .. number, Vectors.prgPicture(vectors, case))
    local analysis = C64Bitmap.analyze(picture, case.pixel_width == 1 and 'logicalPixels' or 'pairedPixels')
    expect({ analysis.background_index, analysis.background_candidates, analysis.background_incompatible_cell_count },
        { case.background_index, case.background_candidates, case.background_incompatible_cell_count },
        case.name .. ', background')
    local report, encoded = C64Bitmap.checkPRG(picture, case.mode, case.pixel_width)
    expect(report, case.report, case.name .. ', PRG report')
    assert((encoded ~= nil) == (case.prg ~= nil), case.name .. ': hardware bytes and a PRG must come together')
    if encoded then
      local prg = C64Bitmap.prg(encoded, case.border_color)
      expect({ #prg, Vectors.crc32(prg), Vectors.crc32(encoded.bitmap), Vectors.crc32(encoded.screen),
          Vectors.crc32(encoded.color_ram) }, { case.prg.size, case.prg.crc32, case.prg.bitmap_crc32,
          case.prg.screen_crc32, case.prg.color_ram_crc32 }, case.name .. ', PRG size and CRC-32s')
    end
  end
  return checks
end

return Vectors
