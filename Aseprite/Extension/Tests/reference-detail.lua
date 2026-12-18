local file = assert(io.open('Aseprite/Extension/src/c64-crt-monitor.lua', 'rb'))
local source = file:read('*a')
file:close()

-- Placements: visible, non-annotation reference cels in stacking order.
local helpers = assert(source:match('(%-%- Visible reference cels in stacking order.-)\n%-%- drawSprite omits reference layers'))
local env = setmetatable({ isAnnotationLayer = function(layer) return layer.annotation == true end }, { __index = _G })
local resizes = {}
env.Image = function(other)
  local image = { width = other.width, height = other.height }
  function image:resize(options)
    resizes[#resizes + 1] = { width = options.width, height = options.height, method = options.method }
    self.width, self.height = options.width, options.height
  end
  return image
end
local placementsOf, detailed, resampled = assert(load(helpers
    .. '\nreturn referencePlacements, hasDetailedReference, resampledReference', 'reference detail', 't', env))()

local function rect(x, y, width, height) return { x = x, y = y, width = width, height = height } end
local function reference(name, imageWidth, imageHeight, bounds, extra)
  local layer = { name = name, isVisible = true, isReference = true, isGroup = false }
  for key, value in pairs(extra or {}) do layer[key] = value end
  function layer:cel()
    if not imageWidth then return nil end
    return { bounds = bounds, image = { width = imageWidth, height = imageHeight } }
  end
  return layer
end
local sprite = { layers = {
  reference('photo', 983, 656, rect(0, 0, 160, 200)),
  { name = 'artwork', isVisible = true, isReference = false, isGroup = false },
  reference('hidden', 320, 200, rect(0, 0, 160, 200), { isVisible = false }),
  reference('clashes', 160, 200, rect(0, 0, 160, 200), { annotation = true }),
  { name = 'group', isVisible = true, isGroup = true, layers = {
    reference('empty frame'),
    reference('same size', 160, 200, rect(0, 0, 160, 200)),
  } },
  { name = 'hidden group', isVisible = false, isGroup = true, layers = {
    reference('inside hidden group', 640, 400, rect(0, 0, 160, 200)),
  } },
} }
local placements = placementsOf(sprite, 1)
assert(#placements == 3, 'Visible, non-annotation references only, including groups')
assert(placements[1].width == 983 and placements[1].bounds.width == 160, 'Bottom reference first, with its canvas placement')
assert(placements[2] == false, 'A reference without a cel keeps its slot')
assert(placements[3].width == 160, 'Group children follow in stacking order')
assert(detailed(placements), 'A 983x656 image on a 160x200 placement is high-resolution')
assert(not detailed({ placements[3], false }), 'Same-size references are not')

-- Resampling: large reductions halve before the final smooth step.
resizes = {}
local reduced = resampled({ width = 983, height = 656 }, 160, 107, true)
assert(reduced.width == 160 and reduced.height == 107)
assert(#resizes == 3 and resizes[1].width == 492 and resizes[2].width == 246, 'Halving steps first')
assert(resizes[3].method == 'bilinear', 'Final reduction is smooth')
resizes = {}
resampled({ width = 160, height = 200 }, 600, 400, false)
assert(#resizes == 1 and resizes[1].method == 'nearest', 'Enlarging stays nearest-neighbor')
resizes = {}
resampled({ width = 160, height = 200 }, 160, 200, false)
assert(#resizes == 0, 'Matching sizes are copied unchanged')

-- The unprocessed preview requests the detailed composite at its own size.
local render = assert(source:match('(local function drawsLogicalPixels.-\nend)\n')) .. '\n'
    .. assert(source:match('(local function performRenderImage.-)\nrenderImage = function'))
local renderEnv = {
  bitmapMode = 'Multicolor', laced = { intent = false }, app = {},
  -- Reference cels keep the helper's path, never CRT Monitor Native's.
  live = { eligible = function() return false end },
  -- 160 wide: the render doubles it to 320.
  previewSprite = { width = 160, height = 200, pixelRatio = { width = 2, height = 1 } },
  renderSuperseded = function() return false end,
  doubleHorizontalPixels = function(image) return { width = image.width * 2, height = image.height } end,
  -- VICE's 2x true-aspect window for the doubled 320x200 input.
  unprocessedPreviewImage = function(image) return { width = 600, height = image.height * 2 } end,
}
local shown, requested
renderEnv.showRenderedImage = function(_, _, _, preview) shown = preview end
local perform = assert(load(render .. '\nreturn performRenderImage', 'reference preview', 't', renderEnv))()
local detail = { name = 'detailed' }
perform(function()
  return { width = 160, height = 200 }, 'Frame 1', nil, true, function(width, height)
    requested = { width = width, height = height }
    return detail
  end
end, 'test', true)
assert(requested.width == 600 and requested.height == 400, 'Detail uses the unprocessed preview size')
assert(shown == detail, 'The monitor shows the detailed composite')
perform(function() return { width = 160, height = 200 }, 'Frame 1', nil, true end, 'test', true)
assert(shown.width == 600 and shown.height == 400, 'Without detail the nearest-neighbor preview remains')

print('Reference detail checks passed: placements, high-resolution detection, smooth halving, and preview-size compositing.')
