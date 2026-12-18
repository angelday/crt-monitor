local C64Bitmap = dofile('Aseprite/Extension/src/c64-bitmap.lua')
local Vectors = dofile('Aseprite/Extension/Tests/Support/c64-bitmap-vectors.lua')
local vectors = Vectors.load('Aseprite/Extension/Tests/Vectors/c64-bitmap.json')
local started = os.clock()
local checks = Vectors.check(C64Bitmap, vectors)
local elapsed = os.clock() - started

-- Transparency is refused before the picture's size or clashes, and options
-- out of range are refused.
local transparent = { width = 2, height = 1, indices = { 0, 16 } }
assert(not C64Bitmap.isOpaque(transparent))
for _, report in ipairs({ C64Bitmap.bitmapReport, C64Bitmap.multicolorReport }) do
  local ok, message = pcall(report, transparent, 2)
  assert(not ok and message:find('cannot analyze an image with transparency', 1, true))
end
local report, encoded = C64Bitmap.checkPRG(transparent, 'hires', 2)
assert(Vectors.same(report, { version = 1, mode = 'hires', can_export = false, clash_count = 0,
    reason = 'PRG input must be opaque; resolve transparent pixels before export.' }) and encoded == nil)
local opaque = { width = 1, height = 1, indices = { 0 } }
assert(C64Bitmap.isOpaque(opaque))
assert(not pcall(C64Bitmap.bitmapReport, opaque, 3) and not pcall(C64Bitmap.multicolorReport, opaque, 0))
assert(not pcall(C64Bitmap.analyze, { width = 1, height = 1, indices = { 17 } }))
assert(not pcall(C64Bitmap.analyze, { width = 2, height = 1, indices = { 0 } }))
assert(not pcall(C64Bitmap.analyze, { width = 0, height = 0, indices = {} }))
local _, hires = C64Bitmap.checkPRG(Vectors.prgPicture(vectors, vectors.prg_cases[1]), 'hires', 2)
assert(hires and C64Bitmap.prg(hires, 15):byte(0x0811 - 0x0801 + 3) == 15)
for _, border in ipairs({ -1, 16, 1.5, '1' }) do assert(not pcall(C64Bitmap.prg, hires, border)) end

print(('c64-bitmap.lua matches the C64Bitmap module: %d vector checks in %.0f ms, transparency before size and clashes, and option ranges.')
    :format(checks, elapsed * 1000))
