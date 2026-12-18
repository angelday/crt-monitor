local file = assert(io.open('Aseprite/Extension/src/c64-crt-monitor.lua', 'rb'))
local source = file:read('*a')
file:close()
local implementation = assert(source:match('(local function hiresClashReport.-)\nlocal function runRender'))
local analyze = assert(load(implementation .. '\nreturn hiresClashReport'))()
local function cell(x, y, width, height, colors)
  return { x = x, y = y, width = width, height = height,
    color_indices = colors, split_pixels = true }
end
local function report(width, height, cells)
  return { version = 1, analysis = { width = width, height = height, layout = 'pairedPixels', cells = cells } }
end
local native = analyze(report(24, 8, {
  cell(0, 0, 8, 8, {0, 1}), cell(8, 0, 8, 8, {2, 3}), cell(16, 0, 8, 8, {0, 1, 2})
}), 24, 8, false)
assert(#native.clashes == 1 and native.clashes[1].x == 16 and native.clashes[1].width == 8)
assert(native.clashes[1].excessive_colors and not native.clashes[1].split_pixels
    and not native.clashes[1].missing_background and native.background_index == nil)
local doubled = analyze(report(34, 9, {
  cell(0, 0, 8, 8, {0, 1}), cell(8, 0, 8, 8, {1, 2}),
  cell(16, 0, 8, 8, {3, 4}), cell(24, 0, 8, 8, {3, 4}), cell(32, 0, 2, 8, {5}),
  cell(0, 8, 8, 1, {0}), cell(8, 8, 8, 1, {0, 1, 2})
}), 34, 9, true)
assert(#doubled.clashes == 2)
assert(doubled.clashes[1].x == 0 and doubled.clashes[1].width == 16 and doubled.clashes[1].color_count == 3)
assert(doubled.clashes[2].y == 8 and doubled.clashes[2].height == 1)
local edge = analyze(report(10, 3, {cell(0, 0, 8, 3, {0, 1}), cell(8, 0, 2, 3, {0, 1, 2})}), 10, 3, false)
assert(#edge.clashes == 1 and edge.clashes[1].width == 2 and edge.clashes[1].height == 3)
assert(not pcall(analyze, report(8, 8, {cell(0, 0, 8, 8, {16})}), 8, 8, false))
print('Hires adapter checks passed: independent colors, split pixels, three-color clashes, doubled source grid, clipped edges, invalid colors.')
