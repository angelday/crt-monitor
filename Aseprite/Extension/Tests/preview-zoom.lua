local file = assert(io.open("Aseprite/Extension/src/crt-monitor.lua", "rb"))
local source = file:read("a")
file:close()
local implementation = assert(source:match("\n(function dialogs%.has.-\nend)\n")) .. "\n"
    .. assert(source:match("(function dialogs%.addPreviewCanvas.-)\n\n%-%- DisplayKit supplies"))

local drawn, overlays
local function rect(x, y, w, h)
  return { x = x, y = y, width = w, height = h }
end
local function overlay(_, _, viewport)
  overlays[#overlays + 1] = viewport
end
local env = setmetatable({
  dialogs = {}, Rectangle = rect, Color = function(color) return color end,
  laced = { monitorImage = function(image) return image end },
  paintLayerTints = overlay, paintTargetCell = overlay,
  paintPreviewCursor = function(context, _, _, _, _, viewport) overlay(context, nil, viewport) end
}, { __index = _G })
assert(load(implementation, "preview zoom", "t", env))()

local image = { width = 60, height = 40, bounds = rect(0, 0, 60, 40) }
local function open(legacy)
  -- Asking a real dialog for a method it lacks is an error.
  local dialog = setmetatable({ repaintCount = 0, joined = false, readout = false }, {
    __index = function(_, name) error("Field " .. name .. " does not exist") end })
  function dialog:canvas(widget) self.view = widget end
  function dialog:button(widget) self.reset = widget end
  if not legacy then function dialog:samerow() self.joined = true; return self end end
  function dialog:label(widget) self.readout = widget end
  function dialog:modify(update)
    local widget = self.readout or self.reset
    assert(widget.id == update.id)
    widget.text = update.text
  end
  function dialog:repaint()
    overlays = {}
    self.repaintCount = self.repaintCount + 1
    self.view.onpaint { context = { width = 60, height = 40, fillRect = function() end,
      drawImage = function(_, shown, src, dst)
        assert(shown == image and src == image.bounds, "draw the full cached render")
        drawn = dst
      end } }
    for _, viewport in ipairs(overlays) do
      assert(viewport.x == drawn.x and viewport.y == drawn.y
          and viewport.width == drawn.width and viewport.height == drawn.height)
      assert(viewport.scaleX == drawn.width / image.width and viewport.scaleY == drawn.height / image.height)
    end
    assert(#overlays == 3, "all overlays use the image viewport")
  end
  local state = { rendered = image, sourceWidth = 30, sourceHeight = 20, cellGeometry = {} }
  env.dialogs.addPreviewCanvas(dialog, state, image.width, image.height)()
  dialog:repaint()
  return dialog, state
end

local dialog, state = open()
assert(dialog.joined and dialog.readout.text == "100%" and drawn.x == 0 and drawn.y == 0)
for _, percent in ipairs { 125, 150, 175, 200 } do
  dialog.view.onwheel { x = 20, y = 16, deltaY = -1 }
  assert(dialog.readout.text == percent .. "%")
  assert(drawn.x == 20 - 20 * percent / 100 and drawn.y == 16 - 16 * percent / 100, "keep the zoom anchor")
end
dialog.view.onmousedown { x = 20, y = 16 }
dialog.view.onmousemove { x = 30, y = 19 }
dialog.view.onmouseup()
assert(drawn.x == -10 and drawn.y == -13, "drag pans the zoomed image")
-- The next render replaces the state's image and keeps the window.
image = { width = 60, height = 40, bounds = rect(0, 0, 60, 40) }
state.rendered = image
dialog:repaint()
assert(dialog.readout.text == "200%" and drawn.x == -10 and drawn.y == -13, "same-size refresh keeps the view")
local refreshed = dialog
refreshed.reset.onclick()
assert(refreshed.readout.text == "100%" and drawn.x == 0 and drawn.y == 0)
local count = refreshed.repaintCount
for _ = 1, 2 do refreshed.view.ontouchmagnify { x = 20, y = 16, magnification = 0.05 } end
assert(refreshed.repaintCount == count, "pinch waits for a new step")
refreshed.view.ontouchmagnify { x = 20, y = 16, magnification = 0.05 }
assert(refreshed.readout.text == "125%")
refreshed.view.ontouchmagnify { x = 20, y = 16, magnification = 50 }
assert(refreshed.readout.text == "3200%" and drawn.width == 60 * 32)
refreshed.view.onwheel { x = 20, y = 16, deltaY = 1 }
assert(refreshed.readout.text == "2400%", "zooming out responds at the upper limit")
assert(image.width == 60 and image.height == 40, "zoom leaves the output size intact")

local legacy = open(true)
assert(legacy.reset.text == "Default zoom (100%)")
legacy.view.onwheel { x = 20, y = 16, deltaY = -1 }
assert(legacy.reset.text == "Default zoom (125%)")
legacy.reset.onclick()
assert(legacy.reset.text == "Default zoom (100%)")
print("Stock preview zoom checks passed for wheel, pinch, pan, reset, overlays, refresh, and older dialogs.")
