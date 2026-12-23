-- The monitor's controls: which ones each kind of document gets, in which rows,
-- where CRT options dock, what showing and hiding them does to the window, and
-- Refresh, which is available only with Auto-refresh off.
local file = assert(io.open('Aseprite/Extension/src/crt-monitor.lua', 'rb'))
local source = file:read('a')
file:close()
local implementation = assert(source:match('(showRenderedImage = function.-\nend)\n\n%-%- The stock preview uses')) .. '\n'
    .. assert(source:match('(function dialogs%.addPreviewCanvas.-\nend)\n\n%-%- DisplayKit supplies')) .. '\n'
    .. assert(source:match('\n(function dialogs%.has.-\nend)\n')) .. '\n'
    .. assert(source:match('\n(function live%.optionsStack.-\nend)\n')) .. '\n'
    .. assert(source:match('\n(function live%.toggleCRTOptions.-\nend)\n'))

-- Aseprite's rows: a widget joins the row while its kind stays the same or
-- samerow comes before it; newrow, tab, and a separator end the row. Each host
-- has its own methods, and asking a real dialog for another one is an error.
-- 'stock' stacks widgets only in tabs, 'native' has columns too, and 'older' is
-- an Aseprite without samerow. Tabs and columns are one widget of their row.
local function newDialog(options, host)
  local dialog = { rows = {}, widgets = {}, data = {}, bounds = { x = 100, y = 50, width = 600, height = 500 },
    onclose = options.onclose, repaints = 0 }
  local row, kind, joined, stacked
  local function add(name, widget)
    if stacked then return dialog end
    if name == 'separator' or not row or not (joined or kind == name) then
      row = {}
      dialog.rows[#dialog.rows + 1] = row
    end
    row[#row + 1] = name == 'separator' and '---' or widget.text or name
    kind, joined = name, false
    if widget.id then
      dialog.widgets[widget.id] = widget
      if name == 'check' then dialog.data[widget.id] = widget.selected end
    end
    dialog.widgets[widget.text or name] = widget
    return dialog
  end
  for _, name in ipairs({ 'button', 'canvas', 'check', 'label', 'separator' }) do
    dialog[name] = function(_, widget) return add(name, widget) end
  end
  function dialog:newrow() row = nil end
  if host ~= 'older' then
    function dialog:samerow() joined = true; return self end
    function dialog:tab(widget) assert(widget.visible == false, 'One page shows no tab'); stacked = true end
    -- As Aseprite does: it reads these fields, ends the row, reads the id and
    -- the rest, and only then starts a row, if there is still none.
    function dialog:endtabs(widget)
      local _ = widget.selected, widget.align, widget.onchange
      stacked, row, kind = false, nil, 'tabs'
      local id = widget.id
      joined = row ~= nil
      add('tabs', { id = id, visible = widget.visible })
    end
  end
  if host == 'native' then
    function dialog:crtmonitor(widget)
      if not self.view then add('crtmonitor', {}) end
      self.view = widget
    end
    function dialog:column(widget) joined = true; add('column', widget); stacked = true end
    function dialog:endcolumn() stacked = false end
  end
  function dialog:modify(update)
    for key, value in pairs(update) do self.widgets[update.id][key] = value end
  end
  function dialog:show() end
  function dialog:repaint() self.repaints = self.repaints + 1 end
  function dialog:close() self.closed = true; self.onclose() end
  return setmetatable(dialog, { __index = function(_, name)
    if name == 'sizeHint' then
      -- The options are taller than this picture.
      local options = dialog.widgets.crt_options
      return options and options.visible and { width = 700, height = 560 } or { width = 600, height = 500 }
    end
    if name == 'view' or name == 'closed' then return nil end
    error('Field ' .. name .. ' does not exist')
  end })
end

local function open(options)
  local env, scheduled, shown, separate = nil, 0, 0, 0
  local nothing = function() end
  local timer = { isRunning = false, start = nothing, stop = nothing }
  env = setmetatable({
    dialogs = {}, emulation = options.emulation or 'VICE', bitmapMode = options.bitmapMode or 'Multicolor',
    laced = { intent = options.laced or false, flicker = true, timer = timer },
    live = { addCRTOptions = function(_, docked) assert(docked) end, showCRTOptions = function() shown = shown + 1 end,
      centerOff = {}, viewOptions = function() return {} end },
    refreshAdvancedPalette = nothing, showAdvancedOptions = function() separate = separate + 1 end,
    autoRefresh = options.autoRefresh ~= false, clashCheck = true, cellOutline = false, trueAspect = true,
    renderScale = 2, extensionVersion = '',
    extensionPreferences = { dockedCRTOptions = options.optionsShown }, previewDialogsBeingReplaced = {},
    mameSettings = {}, mamePixelAspectLabel = function() return 'Square' end,
    previewSprite = { id = 1 }, previewFrameNumber = 1, previewCursorTimer = timer, previewRefreshTimer = timer,
    app = {}, Align = { BOTTOM = 1, RIGHT = 2 },
    Rectangle = function(x, y, width, height) return { x = x, y = y, width = width, height = height } end,
    Dialog = function(dialog) return newDialog(dialog, options.live and 'native' or options.older and 'older' or 'stock') end,
    previewSize = function(image) return image.width, image.height end,
    bitmapCanvasMismatch = nothing, refreshPreviewInfo = nothing, startPreviewTracking = nothing, saveDocumentProfile = nothing,
    schedulePreviewRefresh = function(documentChange)
      assert(not documentChange, 'Catching up always renders')
      scheduled = scheduled + 1
    end
  }, { __index = function(_, name)
    -- The layers and tints a render updates elsewhere.
    return _G[name] or name:find('^update') and nothing or nil
  end })
  if options.live then
    env.live.current = { sprite = env.previewSprite }
    env.CRTMonitor = { zoomLabel = options.live == 'zoomLabel' }
  end
  assert(load(implementation, 'monitor controls', 't', env))()
  local function render(width)
    env.showRenderedImage('Active frame 1', 320, 200, { width = width or 600, height = 400 }, nothing, false, false)
    return env.dialogs.preview
  end
  local counts = { shown = function() return shown end, separate = function() return separate end }
  return render(), env, function() return scheduled end, render, counts
end

local function check(name, options, expected)
  local dialog = open(options)
  local rows = {}
  for index, row in ipairs(dialog.rows) do rows[index] = table.concat(row, ' | ') end
  local actual = table.concat(rows, '\n')
  expected = table.concat(expected, '\n')
  assert(actual == expected, name .. ':\n' .. actual .. '\nexpected:\n' .. expected)
end

local windows = 'CRT options | Document Info | Export'
check('Multicolor', {}, { 'canvas | tabs', 'canvas', 'Auto-refresh | Clashes | Cell outline',
  'Default zoom | 100% | Refresh', '---', windows })
check('Hires', { bitmapMode = 'Hires' }, { 'canvas | tabs', 'Auto-refresh | Clashes | Cell outline',
  'Default zoom | 100% | Refresh', '---', windows })
check('Laced', { laced = true }, { 'canvas | tabs', 'Auto-refresh | Flicker', 'Default zoom | 100% | Refresh', '---',
  windows })
check('MAME', { emulation = 'MAME' }, { 'canvas | tabs', 'Auto-refresh', 'Default zoom | 100% | Refresh', '---',
  windows })
check('Older Aseprite', { older = true }, { 'canvas', 'canvas', 'Auto-refresh | Clashes | Cell outline',
  'Default zoom (100%) | Refresh', '---', windows })
check('Live', { live = 'zoomLabel' }, { 'crtmonitor | column', 'canvas',
  'Auto-refresh | Center | Clashes | Cell outline', 'Default zoom | 100% | Refresh', '---', windows })
check('Live without a zoom label', { live = true }, { 'crtmonitor | column', 'canvas',
  'Auto-refresh | Center | Clashes | Cell outline', 'Default zoom | Refresh', '---', windows })

-- The CRT options button shows and hides the docked options, remembers which,
-- and leaves the window as it was.
local function at(dialog, width, height, message)
  local bounds = dialog.bounds
  assert(bounds.x == 100 and bounds.y == 50 and bounds.width == width and bounds.height == height,
      string.format('%s: %d,%d %dx%d', message, bounds.x, bounds.y, bounds.width, bounds.height))
end
for _, live in ipairs({ false, 'zoomLabel' }) do
  local dialog, env, _, _, counts = open { live = live }
  local options, button = dialog.widgets.crt_options, dialog.widgets['CRT options']
  assert(options.visible == false, 'CRT options start hidden')
  button.onclick()
  assert(options.visible == true and env.extensionPreferences.dockedCRTOptions == true)
  at(dialog, 700, 560, 'shown')
  button.onclick()
  assert(options.visible == false and env.extensionPreferences.dockedCRTOptions == false)
  at(dialog, 600, 500, 'hidden')
  -- A window with room for them keeps its height, both ways.
  dialog.bounds = { x = 100, y = 50, width = 800, height = 600 }
  button.onclick()
  at(dialog, 900, 600, 'shown in a taller window')
  button.onclick()
  at(dialog, 800, 600, 'hidden in a taller window')
  assert(counts.separate() == 0, 'Docked options open no window')
  assert(open({ live = live, optionsShown = true }).widgets.crt_options.visible == true, 'The next monitor remembers')
end
do
  local dialog, _, _, _, counts = open { older = true }
  dialog.widgets['CRT options'].onclick()
  assert(counts.separate() == 1, 'An older Aseprite opens CRT options in a window')
end

-- A render keeps the window, so a slider keeps its drag, until the size changes.
for _, live in ipairs({ false, 'zoomLabel' }) do
  local dialog, _, _, render, counts = open { live = live, optionsShown = true }
  local repaints = dialog.repaints
  assert(render() == dialog and not dialog.closed and dialog.repaints > repaints and counts.shown() == 1)
  local wider = render(640)
  assert(wider ~= dialog and dialog.closed and wider.widgets.crt_options.visible == true)
end

-- Refresh follows Auto-refresh, and turning Auto-refresh on again catches up.
for _, live in ipairs({ false, 'zoomLabel' }) do
  local dialog, env, scheduled, render = open { live = live }
  assert(dialog.widgets.refresh.enabled == false, 'Auto-refresh on disables Refresh')
  dialog.data.auto_refresh = false
  dialog.widgets.auto_refresh.onclick()
  assert(env.autoRefresh == false and dialog.widgets.refresh.enabled == true and scheduled() == 0)
  dialog.data.auto_refresh = true
  dialog.widgets.auto_refresh.onclick()
  assert(env.autoRefresh == true and dialog.widgets.refresh.enabled == false and scheduled() == 1)
  -- The next render keeps Refresh right.
  env.autoRefresh = false
  assert(render() == dialog and dialog.widgets.refresh.enabled == true)
end
assert(open({ autoRefresh = false }).widgets.refresh.enabled == true, 'A saved Auto-refresh off enables Refresh')

print('Monitor controls checks passed: the rows for each kind of document, stock and live, the docked CRT options, the kept window, and Refresh following Auto-refresh.')
