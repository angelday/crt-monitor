-- The C64's hires and multicolor bitmap rules and the PRG export, ported from the app's
-- C64Bitmap module (C64 Graphics Explorer/Services/Bitmap) so the extension needs no
-- native helper for them. The module's tests write vectors that hold this port to the
-- module's answers: Aseprite/Extension/Tests/Vectors/c64-bitmap.json.
--
-- It works on canonical C64 indices and maps no colors itself. crtdisplaykit maps them,
-- as it does for a render, and writes them as an indexed PAM, which
-- crtdisplaykit-helper.lua's Helper.loadImage reads into an indexed image. Reports and
-- PRG checks are version 1 tables with the module's field names in snake case, as the
-- vectors hold them.
--
-- A picture is { width = w, height = h, indices = { ... } }: one index per pixel, row
-- by row, 0-15 for C64 colors and 16 for a transparent pixel.

local C64Bitmap = {}

local cellHeight = 8
local transparentIndex = 16
local transparencyMessage = "cannot analyze an image with transparency"
local opaqueReason = "PRG input must be opaque; resolve transparent pixels before export."

local bits = {}
for index = 0, 15 do bits[index] = 1 << index end

local function layoutFor(pixelWidth)
  if pixelWidth == nil or pixelWidth == 2 then return "pairedPixels" end
  if pixelWidth == 1 then return "logicalPixels" end
  error("invalid pixel width " .. tostring(pixelWidth) .. "; expected 1 or 2", 3)
end

local function cellWidthFor(layout)
  return layout == "logicalPixels" and 4 or 8
end

local function bitCount(mask)
  local count = 0
  while mask ~= 0 do
    mask = mask & (mask - 1)
    count = count + 1
  end
  return count
end

local function contains(list, value)
  for _, item in ipairs(list) do
    if item == value then return true end
  end
  return false
end

-- Reads crtdisplaykit's canonical indices, loaded by Helper.loadImage.
function C64Bitmap.pictureFromImage(image)
  if image.colorMode ~= ColorMode.INDEXED then
    error("crtdisplaykit's indices did not load as an indexed image", 2)
  end
  local bytes, stride, width, height = image.bytes, image.rowStride, image.width, image.height
  local indices, count, byte = {}, 0, string.byte
  for y = 0, height - 1 do
    local row = y * stride
    for x = 1, width do
      count = count + 1
      indices[count] = byte(bytes, row + x)
    end
  end
  return { width = width, height = height, indices = indices }
end

function C64Bitmap.isOpaque(picture)
  for _, index in ipairs(picture.indices) do
    if index == transparentIndex then return false end
  end
  return true
end

-- Measures the colors of every cell and the best shared background, as
-- C64BitmapAnalyzer does for the whole picture: cells start at the top left, and
-- cells at the right and bottom edges are clipped.
function C64Bitmap.analyze(picture, layout)
  layout = layout or "pairedPixels"
  assert(layout == "pairedPixels" or layout == "logicalPixels", "unknown cell layout " .. tostring(layout))
  local width, height, indices = picture.width, picture.height, picture.indices
  if math.type(width) ~= "integer" or math.type(height) ~= "integer" or width <= 0 or height <= 0
      or #indices ~= width * height then
    error("invalid picture dimensions", 2)
  end
  local paired = layout == "pairedPixels"
  local cellWidth = cellWidthFor(layout)
  local cells, masks, frequencies = {}, {}, {}
  for index = 0, 15 do frequencies[index] = 0 end
  for y = 0, height - 1, cellHeight do
    local bottom = math.min(y + cellHeight, height)
    for x = 0, width - 1, cellWidth do
      local right = math.min(x + cellWidth, width)
      local mask, split = 0, false
      for row = y, bottom - 1 do
        local base = row * width + 1
        for column = x, right - 1 do
          local index = indices[base + column]
          local bit = bits[index]
          if not bit then
            error(index == transparentIndex and transparencyMessage
                or "invalid C64 color index " .. tostring(index), 2)
          end
          mask = mask | bit
          frequencies[index] = frequencies[index] + 1
          if paired and (column - x) % 2 == 0 and column + 1 < right
              and index ~= indices[base + column + 1] then
            split = true
          end
        end
      end
      local colors = {}
      for index = 0, 15 do
        if mask & bits[index] ~= 0 then colors[#colors + 1] = index end
      end
      cells[#cells + 1] = {
        x = x, y = y, width = right - x, height = bottom - y, color_indices = colors,
        is_complete = right - x == cellWidth and bottom - y == cellHeight, split_pixels = split
      }
      masks[#masks + 1] = mask
    end
  end
  -- Complete cells decide the background when there are any.
  local scored = {}
  for number, cell in ipairs(cells) do
    if cell.is_complete then scored[#scored + 1] = masks[number] end
  end
  if #scored == 0 then scored = masks end
  local candidates, bestCost = {}, nil
  for candidate = 0, 15 do
    if frequencies[candidate] > 0 then
      local others, cost = ~bits[candidate], 0
      for _, mask in ipairs(scored) do
        if bitCount(mask & others) > 3 then cost = cost + 1 end
      end
      if bestCost == nil or cost < bestCost then
        bestCost, candidates = cost, { candidate }
      elseif cost == bestCost then
        candidates[#candidates + 1] = candidate
      end
    end
  end
  -- Ties go to the most frequent color, then the lowest index.
  local background = candidates[1]
  for _, candidate in ipairs(candidates) do
    if frequencies[candidate] > frequencies[background] then background = candidate end
  end
  return {
    width = width, height = height, region = { x = 0, y = 0, width = width, height = height },
    layout = layout, cells = cells, background_index = background, background_candidates = candidates,
    background_incompatible_cell_count = bestCost
  }
end

-- Version 1 of the bitmap report: the complete cell analysis.
function C64Bitmap.bitmapReport(picture, pixelWidth)
  return { version = 1, analysis = C64Bitmap.analyze(picture, layoutFor(pixelWidth)) }
end

-- Version 1 of the multicolor report: the clash rectangles and the detected background.
function C64Bitmap.multicolorReport(picture, pixelWidth)
  local analysis = C64Bitmap.analyze(picture, layoutFor(pixelWidth))
  local clashes = {}
  for _, cell in ipairs(analysis.cells) do
    local count = #cell.color_indices
    local excessive = count > 4
    local missing = count == 4 and not contains(cell.color_indices, analysis.background_index)
    if excessive or missing or cell.split_pixels then
      clashes[#clashes + 1] = {
        x = cell.x, y = cell.y, width = cell.width, height = cell.height, color_count = count,
        excessive_colors = excessive, missing_background = missing, split_pixels = cell.split_pixels
      }
    end
  end
  return {
    version = 1, width = analysis.width, height = analysis.height,
    cell_width = cellWidthFor(analysis.layout), cell_height = cellHeight,
    background_index = analysis.background_index, background_candidates = analysis.background_candidates,
    clashes = clashes
  }
end

local function dimensionsReason(mode, pixelWidth)
  if mode == "hires" then return "Hires PRG requires a 320x200 image with native pixels." end
  return "Multicolor PRG requires a " .. (pixelWidth == 1 and 160 or 320) .. "x200 image with "
      .. (pixelWidth == 1 and "logical" or "paired") .. " pixels."
end

-- The hardware bitmap, screen, and Color RAM bytes of an opaque picture, as
-- C64BitmapEncoder writes them. Returns nil, the reason, and the number of
-- clashing cells when the picture cannot be shown in the mode.
function C64Bitmap.encode(picture, mode, pixelWidth)
  assert(mode == "hires" or mode == "multicolor", "mode must be hires or multicolor")
  pixelWidth = pixelWidth or 2
  local width, hires = picture.width, mode == "hires"
  if picture.height ~= 200 or not (hires and width == 320 and pixelWidth == 2
      or not hires and (pixelWidth == 1 or pixelWidth == 2) and width == 160 * pixelWidth) then
    return nil, dimensionsReason(mode, pixelWidth), 0
  end
  local analysis = C64Bitmap.analyze(picture, pixelWidth == 1 and "logicalPixels" or "pairedPixels")
  local clashCount = 0
  for _, cell in ipairs(analysis.cells) do
    local count = #cell.color_indices
    if count > (hires and 2 or 4) or not hires and (cell.split_pixels
        or count == 4 and not contains(cell.color_indices, analysis.background_index)) then
      clashCount = clashCount + 1
    end
  end
  if clashCount > 0 then
    return nil, "Cannot export " .. mode .. ": " .. clashCount
        .. (clashCount == 1 and " cell has" or " cells have") .. " color clashes.", clashCount
  end
  local background = hires and 0 or analysis.background_index
  local columns, step, depth = hires and 8 or 4, hires and 1 or pixelWidth, hires and 1 or 2
  local indices, bitmap, screen, colorRAM = picture.indices, {}, {}, {}
  for number, cell in ipairs(analysis.cells) do
    local colors, slots = cell.color_indices, nil
    if hires then
      local low = colors[1]
      local high = colors[2] or low
      screen[number], colorRAM[number] = high << 4 | low, 0
      slots = { low, high }
    else
      slots = { background }
      for _, color in ipairs(colors) do
        if color ~= background then slots[#slots + 1] = color end
      end
      while #slots < 4 do slots[#slots + 1] = background end
      screen[number], colorRAM[number] = slots[2] << 4 | slots[3], slots[4]
    end
    -- A color repeated in the slots uses its first slot.
    local slotOf = {}
    for slot = #slots, 1, -1 do slotOf[slots[slot]] = slot - 1 end
    for row = 0, 7 do
      local byte, base = 0, (cell.y + row) * width + cell.x + 1
      for column = 0, columns - 1 do
        byte = byte << depth | slotOf[indices[base + column * step]]
      end
      bitmap[(number - 1) * 8 + row + 1] = byte
    end
  end
  return { mode = mode, bitmap = bitmap, screen = screen, color_ram = colorRAM, background_index = background }
end

-- Version 1 of the PRG eligibility report, and the hardware bytes when the picture
-- can be exported.
function C64Bitmap.checkPRG(picture, mode, pixelWidth)
  local report = { version = 1, mode = mode, can_export = false, reason = opaqueReason, clash_count = 0 }
  if not C64Bitmap.isOpaque(picture) then return report end
  local encoded, reason, clashCount = C64Bitmap.encode(picture, mode, pixelWidth)
  if not encoded then
    report.reason, report.clash_count = reason, clashCount
    return report
  end
  report.can_export, report.reason = true, "Ready to export " .. mode .. "."
  return report, encoded
end

-- BASIC SYS launcher plus an original, literal 6510 viewer, copied from C64PRGEncoder.
-- The program holds the image with interrupts disabled until reset.
local viewer = {
  0x78, 0xd8, -- $0820: SEI; CLD
  0xa5, 0x00, 0x09, 0x07, 0x85, 0x00, -- $0822: LDA $00; ORA #$07; STA $00
  0xa5, 0x01, 0x09, 0x07, 0x85, 0x01, -- $0828: LDA $01; ORA #$07; STA $01
  0xa9, 0x0b, 0x8d, 0x11, 0xd0, -- $082e: LDA #$0b; STA $d011 (display off)
  0xa9, 0x00, 0x8d, 0x15, 0xd0, 0x8d, 0x1a, 0xd0, -- $0833: LDA #0; STA $d015; STA $d01a
  0xa9, 0x7f, 0x8d, 0x0d, 0xdc, 0x8d, 0x0d, 0xdd, 0xad, 0x0d, 0xdc, 0xad, 0x0d, 0xdd, -- $083b: Disable CIA IRQ/NMI sources; acknowledge pending flags
  0xa9, 0x0f, 0x8d, 0x19, 0xd0, -- $0849: LDA #$0f; STA $d019
  0xad, 0x02, 0xdd, 0x09, 0x03, 0x8d, 0x02, 0xdd, -- $084e: LDA $dd02; ORA #3; STA $dd02
  0xad, 0x00, 0xdd, 0x09, 0x03, 0x8d, 0x00, 0xdd, -- $0856: LDA $dd00; ORA #3; STA $dd00
  0xa9, 0x38, 0x8d, 0x18, 0xd0, -- $085e: LDA #$38; STA $d018
  0xad, 0x11, 0x08, 0x8d, 0x20, 0xd0, 0xad, 0x12, 0x08, 0x8d, 0x21, 0xd0, -- $0863: LDA border; STA $d020; LDA background; STA $d021
  0xad, 0x10, 0x08, -- $086f: LDA mode
  0xf0, 0x26, -- $0872: BEQ hires
  0xa2, 0x00, -- $0874: LDX #0
  0xbd, 0x00, 0x10, 0x9d, 0x00, 0xd8, -- $0876: LDA color staging,X; STA color RAM,X
  0xbd, 0x00, 0x11, 0x9d, 0x00, 0xd9, -- $087c: LDA color staging,X; STA color RAM,X
  0xbd, 0x00, 0x12, 0x9d, 0x00, 0xda, -- $0882: LDA color staging,X; STA color RAM,X
  0xe8, -- $0888: INX
  0xd0, 0xeb, -- $0889: BNE pages
  0xbd, 0x00, 0x13, 0x9d, 0x00, 0xdb, 0xe8, 0xe0, 0xe8, -- $088b: LDA $1300,X; STA $db00,X; INX; CPX #$e8
  0xd0, 0xf5, -- $0894: BNE tail
  0xa9, 0x18, -- $0896: LDA #$18 (multicolor)
  0xd0, 0x02, -- $0898: BNE enable
  0xa9, 0x08, -- $089a: LDA #$08 (hires)
  0x8d, 0x16, 0xd0, 0xa9, 0x3b, 0x8d, 0x11, 0xd0, -- $089c: STA $d016; LDA #$3b; STA $d011
  0x4c, 0xa4, 0x08, -- $08a4: JMP hold
}

-- The PRG file's bytes: the load address, then everything from $0801 to the end
-- of the bitmap at $3F40.
function C64Bitmap.prg(encoded, borderColor)
  borderColor = borderColor or 0
  if math.type(borderColor) ~= "integer" or borderColor < 0 or borderColor > 15 then
    error("Border color must be a C64 index from 0 to 15.", 2)
  end
  local loadAddress = 0x0801
  local bytes = {}
  for offset = 1, 0x3f40 - loadAddress do bytes[offset] = 0 end
  local function insert(payload, address)
    for offset, value in ipairs(payload) do bytes[address - loadAddress + offset] = value end
  end
  -- 10 SYS 2080, followed by the BASIC end marker.
  insert({ 0x0b, 0x08, 0x0a, 0x00, 0x9e, 0x32, 0x30, 0x38, 0x30, 0, 0, 0 }, 0x0801)
  insert({ encoded.mode == "hires" and 0 or 1, borderColor, encoded.background_index }, 0x0810)
  insert(viewer, 0x0820)
  insert(encoded.screen, 0x0c00)
  insert(encoded.color_ram, 0x1000)
  insert(encoded.bitmap, 0x2000)
  -- string.char takes a limited number of arguments, so convert in slices.
  local parts = { string.char(0x01, 0x08) }
  for first = 1, #bytes, 4096 do
    parts[#parts + 1] = string.char(table.unpack(bytes, first, math.min(first + 4095, #bytes)))
  end
  return table.concat(parts)
end

return C64Bitmap
