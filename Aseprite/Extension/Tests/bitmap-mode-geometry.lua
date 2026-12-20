local file = assert(io.open('Aseprite/Extension/src/crt-monitor.lua', 'rb'))
local source = file:read('*a')
file:close()
-- The document decides 2:1 pixels: setup and the monitor have no switch, and
-- the session and profile keep no setting that could disagree with it.
assert(not source:find('two_to_one_pixels', 1, true), 'No 2:1 pixels switch')
assert(not source:find('twoToOnePixels', 1, true), 'No saved 2:1 setting')
local logical = assert(source:match('(local function drawsLogicalPixels.-\nend)\n'))
local implementation = assert(source:match('(local function performRenderImage.-)\nrenderImage = function'))
local environment = {
  emulation = 'VICE', laced = { intent = false }, app = {},
  -- The helper's path unless a check below makes the monitor live.
  live = { eligible = function() return false end },
  renderSuperseded = function() return false end,
  doubleHorizontalPixels = function(image)
    return { width = image.width * 2, height = image.height }
  end,
  unprocessedPreviewImage = function(image) return image end
}
local received
local function capture(image, doubled)
  received = { width = image.width, height = image.height, doubled = doubled }
end
environment.runRender = function(image, _, _, _, _, doubled)
  capture(image, doubled)
end
environment.showRenderedImage = function(_, width, height, _, _, doubled)
  capture({ width = width, height = height }, doubled)
end
environment.laced.render = function(image)
  capture(image, false)
end
local render = assert(load(logical .. '\n' .. implementation .. '\nreturn performRenderImage', 'mode geometry', 't',
    environment))()
local function useDocument(width, ratioWidth, ratioHeight)
  environment.previewSprite = { width = width, height = 200,
    pixelRatio = { width = ratioWidth, height = ratioHeight } }
  return function()
    return { width = width, height = 200 }, 'Frame 1', nil, environment.unprocessed
  end
end

-- Multicolor doubles 160-wide art, in square pixels or Aseprite's 2:1 pixel
-- ratio, and any other canvas whose pixel ratio is 2:1, and leaves paired
-- 320-wide art alone; Hires never doubles. The CRT and unprocessed paths agree.
local documents = {
  { width = 160, ratio = { 1, 1 }, doubled = true },
  { width = 160, ratio = { 2, 1 }, doubled = true },
  { width = 96, ratio = { 2, 1 }, doubled = true },
  { width = 96, ratio = { 1, 1 }, doubled = false },
  { width = 320, ratio = { 1, 1 }, doubled = false }
}
for _, unprocessed in ipairs({ false, true }) do
  environment.unprocessed = unprocessed
  for _, mode in ipairs({ 'Hires', 'Multicolor' }) do
    environment.bitmapMode = mode
    for _, document in ipairs(documents) do
      render(useDocument(document.width, document.ratio[1], document.ratio[2]), 'test', true)
      local doubled = mode == 'Multicolor' and document.doubled
      assert(received.width == document.width * (doubled and 2 or 1) and received.height == 200,
          mode .. ' ' .. document.width .. ' wide: ' .. received.width)
      assert(received.doubled == doubled, mode .. ' ' .. document.width .. ' wide doubling')
    end
  end
end

-- MAME, a laced intent, and one-off renders never double.
environment.unprocessed = false
environment.bitmapMode = 'Multicolor'
local doubleWide = useDocument(160, 2, 1)
environment.emulation = 'MAME'
render(doubleWide, 'test', true)
assert(received.width == 160 and not received.doubled, 'MAME keeps pixel widths')
environment.emulation = 'VICE'
environment.laced.intent = true
render(doubleWide, 'test', true)
assert(received.width == 160 and not received.doubled, 'A laced intent is already hires-wide')
environment.laced.intent = false
render(doubleWide, 'test', false)
assert(received.width == 160 and not received.doubled, 'Only refreshable renders double')
render(doubleWide, 'test', true)
assert(received.width == 320 and received.doubled)
-- The native live view: a live active-frame render gets the same decision, and
-- live.render doubles the pixels itself, so nothing reaches the helper's path.
local liveFactory = useDocument(160, 1, 1)
environment.makeActiveFrameImage = liveFactory
environment.live.eligible = function() return true end
environment.live.render = function(_, doubled) received = { live = true, doubled = doubled } end
for _, case in ipairs({
  { mode = 'Multicolor', width = 160, ratio = { 1, 1 }, emulation = 'VICE', doubled = true },
  { mode = 'Multicolor', width = 96, ratio = { 2, 1 }, emulation = 'VICE', doubled = true },
  { mode = 'Multicolor', width = 320, ratio = { 1, 1 }, emulation = 'VICE', doubled = false },
  { mode = 'Hires', width = 160, ratio = { 1, 1 }, emulation = 'VICE', doubled = false },
  { mode = 'Multicolor', width = 160, ratio = { 2, 1 }, emulation = 'MAME', doubled = false },
  { mode = 'Multicolor', width = 160, ratio = { 1, 1 }, emulation = 'VICE', laced = true, doubled = false }
}) do
  environment.bitmapMode, environment.emulation = case.mode, case.emulation
  environment.laced.intent = case.laced == true
  environment.makeActiveFrameImage = useDocument(case.width, case.ratio[1], case.ratio[2])
  render(environment.makeActiveFrameImage, 'test', true)
  local name = case.emulation .. ' ' .. case.mode .. ' ' .. case.width .. ' wide live'
  assert(received.live and received.doubled == case.doubled, name)
end
-- Other renders stay on the helper's path even when the monitor could be live.
environment.bitmapMode, environment.emulation, environment.laced.intent = 'Multicolor', 'VICE', false
render(liveFactory, 'test', false)
assert(not received.live and received.width == 160, 'A one-off render is never live')
render(doubleWide, 'test', true)
assert(not received.live and received.width == 320, 'Only the active frame is live')
print('Mode geometry checks passed: the document decides 2:1 pixels, Hires, MAME and laced pictures never double, CRT, unprocessed and live paths agree.')
