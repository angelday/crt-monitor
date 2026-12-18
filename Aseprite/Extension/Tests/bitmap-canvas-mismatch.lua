local file = assert(io.open('Aseprite/Extension/src/c64-crt-monitor.lua', 'rb'))
local source = file:read('*a')
file:close()
local implementation = assert(source:match('(local function bitmapCanvasMismatch.-)\nshowRenderedImage = function'))
local mismatch = assert(load(implementation .. '\nreturn bitmapCanvasMismatch', 'canvas mismatch', 't', _G))()

-- Sizes whose cell grid the checker reads correctly: no warning, checks run.
assert(mismatch('Hires', 320, 200) == nil)
assert(mismatch('Multicolor', 160, 200) == nil)
assert(mismatch('Multicolor', 320, 200) == nil)

-- A Multicolor canvas switched to Hires, and sizes neither mode fits.
assert(mismatch('Hires', 160, 200) == 'canvas 160x200 (needs 320x200)')
assert(mismatch('Hires', 320, 208) == 'canvas 320x208 (needs 320x200)')
assert(mismatch('Multicolor', 384, 272) == 'canvas 384x272 (needs 160x200 or 320x200)')
assert(mismatch('Multicolor', 160, 199) == 'canvas 160x199 (needs 160x200 or 320x200)')

-- Every caller, the helper's render and CRT Monitor Native's, passes the canvas
-- width before 2:1 doubling; the source divides it.
assert(select(2, source:gsub('bitmapCanvasMismatch%(', '')) == 4)
for _, caller in ipairs({ 'local checkClashes = not mame and clashCheck and not bitmapCanvasMismatch(',
    'local checkClashes = emulation ~= "MAME" and clashCheck and not bitmapCanvasMismatch(' }) do
  local at = assert(source:find(caller, 1, true), caller)
  assert(source:find('^checkedBitmapMode,%s+sourceImage%.width // %(usedTwoToOnePixels and 2 or 1%), sourceImage%.height%)',
      at + #caller), caller)
end

print('Bitmap canvas checks passed: fitting sizes run, others report the expected size.')
