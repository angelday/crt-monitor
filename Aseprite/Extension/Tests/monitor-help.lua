-- Exercise the Document Info button and the nonmodal help window.
local function read(name)
  local file = assert(io.open('Aseprite/Extension/src/' .. name, 'rb'))
  local text = file:read('a')
  file:close()
  return text
end
local source = read('crt-monitor.lua')
local keys = read('crt-monitor.aseprite-keys')
local dialogs = assert(source:match('(local function refreshPreviewInfo.-)\n%-%- Canvas sizes'))
local helpTitle = 'Help and keyboard shortcuts'

for _, mode in ipairs({ 'VICE', 'MAME', 'laced' }) do
  local isLaced = mode == 'laced'
  if isLaced then mode = 'VICE' end
  local windows = {}
  local function dialog(d)
    d.buttons, d.rows = {}, {}
    function d:button(b) self.buttons[b.text] = b.onclick end
    function d:label(l) if l.label then self.rows[l.label] = l.text end end
    function d:newrow() end
    function d:separator() end
    function d:modify() end
    function d:show(options)
      assert(options.wait == false)
      windows[#windows + 1] = self
    end
    function d:close() self.closed = true; self.onclose() end
    return d
  end
  local env = setmetatable({
    Dialog = dialog, dialogs = { previewInfo = { 'Frame 1' } }, emulation = mode,
    laced = { intent = isLaced },
    refreshDocumentProfileSummary = function() end,
    showAboutDialog = function() windows[#windows + 1] = 'about' end
  }, { __index = _G })
  assert(load(dialogs .. '\nshowPreviewInfo()', 'Info and help', 't', env))()
  local info = assert(windows[1])
  local open = assert(info.buttons[helpTitle])
  open()
  open()
  assert(#windows == 2 and not info.closed)
  local help = windows[2]
  assert(help.title == helpTitle and help.rows['CRT options'] and help.rows.Refresh)
  assert(help.rows['Default zoom'] and help.rows['Auto-refresh'])
  assert((help.rows.Clashes ~= nil) == (mode == 'VICE' and not isLaced))
  assert((help.rows['Cell outline'] ~= nil) == (mode == 'VICE' and not isLaced))
  assert((help.rows.Flicker ~= nil) == isLaced)
  local available = {
    C64PictureWorkshop = true,
    C64ToggleClashLayer = mode == 'VICE' and not isLaced
  }
  for command, key in keys:gmatch('<key command="(.-)" shortcut="(.-)"') do
    assert((help.rows[key] ~= nil) == available[command], mode .. ' shortcut ' .. key)
  end
  help:close()
  assert(not info.closed)
  open()
  info.buttons.Close()
  assert(info.closed and windows[3].closed)
  -- About opens from Document Info.
  info.buttons.About()
  assert(windows[4] == 'about')
end
print('Document Info help and default keyboard shortcuts passed for both emulations and laced pictures.')
