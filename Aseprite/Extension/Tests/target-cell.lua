local file = assert(io.open('Aseprite/Extension/src/crt-monitor.lua', 'rb'))
local source = file:read('*a')
file:close()
local implementation = assert(source:match('(%-%- Maps source coordinates.-)\n%-%- The editor can composite reference cels'))
local env = setmetatable({ dialogs = {} }, { __index = _G })
env.Rectangle = function(x, y, width, height) return { x = x, y = y, width = width, height = height } end
env.Color = function(value) return value end
local paint, tint = assert(load(implementation
    .. '\nreturn paintTargetCell, paintLayerTints', 'target cell', 't', env))()

local function outline(preview, viewport)
  local rects = {}
  local context = { save = function() end, restore = function() end, beginPath = function() end,
    rect = function() end, clip = function() end }
  function context:fillRect(rect) rects[#rects + 1] = rect end
  paint(context, preview, viewport)
  if #rects == 0 then return nil end
  local top, left, bottom, right = rects[1], rects[3], rects[2], rects[4]
  assert(top.height == 1 and bottom.height == 1 and left.width == 1 and right.width == 1)
  assert(context.color.r == 255 and context.color.g == 255 and context.color.b == 255)
  return { x = top.x, y = top.y, right = right.x + 1, bottom = bottom.y + 1 }
end

-- 160x200 Multicolor doubled for 2:1 display, 2x render, true aspect, 200%
-- zoom: VICE's 600x400 window, 3.75 pixels per source column, two rows per row.
local multicolor = {
  rendered = { width = 600, height = 400 }, sourceWidth = 160, sourceHeight = 200,
  unprocessed = false, cellWidth = 4, cellHeight = 8
}
local viewport = { x = 0, y = 0, width = 360, height = 240, sourceX = 0, sourceY = 0, scaleX = 2, scaleY = 2 }
env.cellOutline = true
env.previewTargetPoint = nil
assert(outline(multicolor, viewport) == nil, 'No focus point means no outline')
env.previewTargetPoint = { x = 5, y = 9 }
local box = outline(multicolor, viewport)
-- Cell 4..8 x 8..16 at 7.5 canvas pixels per source column; rows follow the
-- render's, matching the brush preview's mapping of the same pixels.
assert(box.x == 30 and box.right == 60, 'Multicolor cell spans four true-aspect columns')
assert(box.y == 32 and box.bottom == 64, 'Rows follow the render without an offset')
assert(outline(setmetatable({ cellWidth = false }, { __index = multicolor }), viewport) == nil,
    'MAME previews have no cells to outline')
-- The outline follows the view as it pans.
local scrolled = { x = 0, y = 0, width = 360, height = 240, sourceX = 10, sourceY = 20, scaleX = 2, scaleY = 2 }
box = outline(multicolor, scrolled)
assert(box.x == 10 and box.y == -8, 'Outline follows the panned view')
-- Without a viewport, the same cell at the render's own scale.
box = outline(multicolor, nil)
assert(box.x == 15 and box.right == 30 and box.y == 16 and box.bottom == 32, 'No viewport uses the render scale')
-- The Cell outline checkbox hides it everywhere.
env.cellOutline = false
assert(outline(multicolor, viewport) == nil and outline(multicolor, nil) == nil, 'Checkbox off hides the outline')
env.cellOutline = true

-- Hires 320x200 at 8x8 cells, square pixels.
local hires = {
  rendered = { width = 640, height = 400 }, sourceWidth = 320, sourceHeight = 200,
  unprocessed = false, cellWidth = 8, cellHeight = 8
}
env.previewTargetPoint = { x = 319, y = 199 }
box = outline(hires, viewport)
assert(box.x == 1248 and box.right == 1280 and box.y == 768 and box.bottom == 800, 'Hires uses 8x8 cells')

-- A partial edge cell stops at the image border.
local partial = {
  rendered = { width = 100, height = 50 }, sourceWidth = 50, sourceHeight = 25,
  unprocessed = false, cellWidth = 8, cellHeight = 8
}
env.previewTargetPoint = { x = 49, y = 24 }
box = outline(partial, { x = 0, y = 0, width = 100, height = 50, sourceX = 0, sourceY = 0, scaleX = 1, scaleY = 1 })
assert(box.x == 96 and box.right == 100 and box.y == 48 and box.bottom == 50, 'Edge cells are clipped to the image')

-- Annotation tints fill cells with the layer's color and opacity, mapped like
-- the outline: the render's geometry, then the zoom.
env.clashMarkerColor = { r = 176, g = 0, b = 255 }
local function tinted(preview, viewport)
  local rects, colors = {}, {}
  local context = { save = function() end, restore = function() end, beginPath = function() end,
    rect = function() end, clip = function() end }
  function context:fillRect(rect) rects[#rects + 1] = rect; colors[#colors + 1] = self.color end
  tint(context, preview, viewport)
  return rects, colors
end
env.previewLayerTints = nil
assert(#tinted(multicolor, viewport) == 0, 'Hidden layers paint no tint')

-- Color clashes: the render's report, here in doubled 320-wide renderer input,
-- lands on the same cells as document coordinates would.
local doubled = { width = 320, height = 200, clashes = { { x = 8, y = 8, width = 8, height = 8 } } }
local withClashes = setmetatable({ clashes = doubled }, { __index = multicolor })
env.clashCheck = true
env.previewLayerTints = { clashOpacity = 100 }
local rects, colors = tinted(withClashes, viewport)
assert(#rects == 1 and colors[1].a == 100, 'Clash tint uses the Color clashes layer opacity')
assert(colors[1].r == 176 and colors[1].g == 0 and colors[1].b == 255, 'Clash tint uses the layer color')
assert(rects[1].x == 30 and rects[1].width == 30 and rects[1].y == 32 and rects[1].height == 32,
    'A doubled-input clash cell tints its logical 4x8 cell')
rects = tinted(withClashes, nil)
assert(rects[1].x == 15 and rects[1].width == 15 and rects[1].y == 16 and rects[1].height == 16,
    'Without a viewport the tint uses the render scale')
env.clashCheck = false
assert(#tinted(withClashes, viewport) == 0, 'Clashes off leaves no clash tint, like the emptied layer')
env.clashCheck = true
assert(#tinted(multicolor, viewport) == 0, 'Without a clash report there is nothing to tint')
env.previewLayerTints = nil

print('Target cell checks passed: cell geometry, CRT rows, panning, render scale, checkbox, Hires cells, edge clipping, and clash tints.')
