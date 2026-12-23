local file = assert(io.open('Aseprite/Extension/src/crt-monitor.lua', 'rb'))
local source = file:read('*a')
file:close()

-- Exercise the registered command without opening Aseprite or exiting the
-- test process. The restart stand-in records what the waiter would read.
local prefs, alerts, replies, chooser, rendered, ticket, exitCount, guard
local app = {
  apiVersion = 25, isUIAvailable = true, preferences = {}, command = {},
  fs = { tempPath = '/tmp', joinPath = function(...) return table.concat({...}, '/') end }
}
local env = setmetatable({
  app = app,
  dofile = function() return { uniqueName = function() return 'crt-monitor-test-1' end } end,
  Timer = function(t)
    function t:start() guard = self end
    function t:stop() guard = nil end
    return t
  end,
  Dialog = function(d)
    function d:add(widget) self[widget.text] = widget end
    d.label, d.button, d.separator = d.add, d.add, d.add
    function d:newrow() end
    function d:show() chooser = self end
    return d
  end,
  io = { open = function(path, mode)
    assert(path == ticket.path and mode == 'wb')
    return {
      write = function(_, text) ticket.value = text end,
      close = function() ticket.closed = true end
    }
  end },
  os = setmetatable({ remove = function(path)
    assert(ticket.closed and path == ticket.path)
    ticket.removed = true
  end }, { __index = os })
}, { __index = _G })
function env.prepare(path)
  ticket.path = path
  return not ticket.blocked
end
function app.command.Exit()
  assert(ticket.path and not ticket.value, 'waiter must be ready but unarmed before Exit')
  exitCount = exitCount + 1
  return not ticket.refused
end
function app.alert(prompt)
  for _, line in ipairs(prompt.text) do assert(#line <= 62, 'long alert line: ' .. line) end
  alerts[#alerts + 1] = prompt
  if prompt.buttons and prompt.buttons[1] == 'Set' then
    assert(prefs.screen_scale == 2 and prefs.ui_scale == 1, 'Why? changed preferences')
  elseif prompt.buttons and prompt.buttons[1] == 'Restart' then
    assert(prefs.screen_scale == 1 and prefs.ui_scale == 2, 'Set must precede the restart prompt')
  end
  return assert(table.remove(replies, 1), 'unexpected alert: ' .. prompt.title)
end
function env.render() rendered = true end
assert(load(source .. '\nrenderImage = render; prepareRestart = prepare', 'screen scaling', 't', env))()
local commands = {}
env.init { path = '.', newCommand = function(_, command) commands[command.id] = command end }

local function open(screen, ui, choices, options)
  prefs = { screen_scale = screen, ui_scale = ui }
  app.preferences.general = prefs
  alerts, replies, chooser, rendered, ticket, exitCount, guard = {}, choices or {}, nil, false, options or {}, 0, nil
  app.sprite = { layers = {}, palettes = {}, properties = function(_, profile)
    assert(not profile, 'scaling saved a document profile')
    return ticket.saved and { schema = 2, emulation = 'MAME' } or {}
  end }
  app.sprites = { app.sprite, { isModified = ticket.modified } }
  commands.C64PictureWorkshop.onclick()
  assert(#replies == 0, 'missing prompt')
end

-- Only the default pair needs a swap. All other pairs go straight to
-- emulation, even custom settings that also have Screen Scaling at 200%.
for _, pair in ipairs({ {1, 2}, {1, 1}, {2, 2}, {3, 1}, {4, 1}, {2, nil} }) do
  open(pair[1], pair[2])
  assert(chooser['VICE (Commodore 64)'] and chooser['MAME (Arcade)'] and #alerts == 0)
  assert(not chooser.Cancel, 'the emulation chooser uses the window close button')
  assert(prefs.screen_scale == pair[1] and prefs.ui_scale == pair[2] and not ticket.path)
end
open(1, 2, {}, { saved = true })
assert(rendered and not chooser and #alerts == 0, 'saved profile should skip first-time setup')

-- A saved profile still gets the scaling prompt, and dismissing it, or
-- choosing Set, opens no monitor.
open(2, 1, { 0 }, { saved = true })
assert(alerts[1].title == 'CRT Monitor - Aseprite Scaling' and not rendered and not chooser)
open(2, 1, { 1, 0 }, { saved = true })
assert(prefs.screen_scale == 1 and prefs.ui_scale == 2 and not rendered and not chooser)

open(2, 1, { 2, 1, 0 })
assert(table.concat(alerts[1].buttons, '/') == 'Set/Why?')
assert(alerts[1].text[1]:find('^Before we can begin,'))
assert(table.concat(alerts[1].text, ' '):find('200%% and UI Element Scaling to 100%%'))
local why = table.concat(alerts[2].text, ' ')
assert(why:find('twice as large') and why:find('same size') and why:find('scanline'))
assert(alerts[3].title == alerts[1].title and prefs.screen_scale == 2 and prefs.ui_scale == 1)
assert(not ticket.path and not chooser and not rendered, 'dismissing the prompt should stop setup')

-- Closing the restart prompt with X returns zero and leaves Aseprite running.
open(2, 1, { 1, 0 })
assert(table.concat(alerts[2].buttons, '/') == 'Restart')
assert(table.concat(alerts[2].text, ' '):find('100%% and UI Element Scaling to 200%%'))
assert(not ticket.path and exitCount == 0 and not chooser and not rendered)
commands.C64PictureWorkshop.onclick()
assert(chooser and #alerts == 2, 'no reminder on later launches at 100% / 200%')

open(2, 1, { 1, 1 })
assert(exitCount == 1 and ticket.value == 'restart' and ticket.closed and not ticket.removed)
guard.ontick()
assert(ticket.removed and not guard, 'ignored Exit must not affect a later quit')
for _, failure in ipairs({ { modified = true }, { refused = true } }) do
  open(2, 1, { 1, 1 }, failure)
  assert(exitCount == 1 and ticket.removed and not ticket.value and not guard, 'quit canceled')
end
open(2, 1, { 1, 1, 1 }, { blocked = true })
assert(exitCount == 0 and table.concat(alerts[3].text, ' '):find('Quit and reopen Aseprite'))

local monitor = assert(source:match('\nshowRenderedImage = function.-\nend\n'))
local canvas = assert(source:match('\nfunction dialogs%.addPreviewCanvas.-\nend\n'))
assert(monitor:find('dialogs.addPreviewCanvas', 1, true) and canvas:find('autoscaling = false,', 1, true))
assert(not monitor:find('ScreenScaling') and not monitor:find('screen_scaling'))
print('Screen scaling checks passed: default pair, Why?, Set, dismissing the restart prompt, restart, canceled quit, and saved profiles with and without the default pair.')
