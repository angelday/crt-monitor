-- Run the standard extension with each platform's helper selection. The
-- checkbox and keyboard command share the layer, profile and refresh path.
local file = assert(io.open('Aseprite/Extension/src/crt-monitor.lua', 'rb'))
local source = file:read('a')
file:close()
for _, host in ipairs({ 'windows', 'linux', 'macos' }) do
  local commands, saved, refreshes = {}, nil, 0
  local art = { isImage = true, name = 'Art', properties = function() return {} end }
  local sprite = { layers = { art }, properties = function(_, profile) saved = profile end }
  local app = {
    apiVersion = 25, isUIAvailable = true, os = { [host] = true }, sprite = sprite, layer = art,
    fs = { joinPath = function(...) return table.concat({...}, '/') end },
    transaction = function(_, fn) fn() end, refresh = function() end
  }
  local checkbox
  local function noop() end
  local env = setmetatable({
    app = app, dofile = function() return {} end,
    Timer = function(t) t.start, t.stop = noop, noop; return t end,
    Dialog = function(dialog)
      dialog.data = {}
      dialog.canvas, dialog.button, dialog.newrow = noop, noop, noop
      dialog.separator, dialog.show, dialog.repaint = noop, noop, noop
      function dialog:check(widget)
        self.data[widget.id] = widget.selected
        if widget.id == 'clash_check' then
          checkbox = function(enabled)
            self.data.clash_check = enabled
            widget.onclick()
          end
        end
      end
      return dialog
    end,
    redraw = function() refreshes = refreshes + 1 end
  }, { __index = _G })
  local bind, show = assert(load(source .. [[
    startPreviewTracking = function() end
    return function(mode, opened)
      previewSprite, emulation, autoRefresh = app.sprite, mode, false
      dialogs.preview = opened and { repaint = function() end } or nil
      activeFrameRefresh = redraw
    end, function()
      dialogs.preview = nil
      showRenderedImage("Active frame 1", 320, 200, { width = 640, height = 400 }, redraw, false, false, nil)
    end
  ]], 'Clash shortcut on ' .. host, 't', env))()
  env.init { path = '.', preferences = {}, newCommand = function(_, cmd) commands[cmd.id] = cmd end }
  local toggle = assert(commands.C64ToggleClashLayer)
  bind('VICE', true)
  assert(not toggle.onenabled(), 'The first checked render creates the layer')
  local marks = { name = 'Renamed', isImage = true, isVisible = false, opacity = 170,
    properties = function() return { colorClashes = true } end }
  sprite.layers[2] = { isGroup = true, layers = { marks } }
  assert(toggle.onenabled())
  toggle.onclick()
  assert(marks.isVisible and saved.clashCheck and refreshes == 1 and app.layer == art)
  toggle.onclick()
  assert(not marks.isVisible and saved.clashCheck == false and refreshes == 2 and app.layer == art)
  -- Exercise the real dialog callback with Auto-refresh off and the eye hidden.
  show()
  checkbox(true)
  assert(marks.isVisible and saved.clashCheck and refreshes == 3 and app.layer == art)
  checkbox(false)
  assert(not marks.isVisible and saved.clashCheck == false and refreshes == 4 and app.layer == art)
  app.sprite = {}
  assert(not toggle.onenabled())
  app.sprite = sprite
  bind('MAME', true)
  assert(not toggle.onenabled())
  bind('VICE', false)
  assert(not toggle.onenabled())
end
print('Color clashes checkbox and shortcut passed on simulated Windows, Linux and macOS hosts.')
