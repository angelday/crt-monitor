local file = assert(io.open('Aseprite/Extension/src/c64-crt-monitor.lua', 'rb'))
local source = file:read('*a')
file:close()
local implementation = assert(source:match('(local function findVICEExecutable.-)\nshowExportDialog = function'))
-- The launcher quotes with crtdisplaykit-helper.lua's shell quoting.
local helperApp = {}
local Helper = assert(loadfile('Aseprite/Extension/src/crtdisplaykit-helper.lua', 't',
    setmetatable({ app = helperApp }, { __index = _G })))()
local root = os.tmpname()
os.remove(root)
local function quote(value) return "'" .. value:gsub("'", "'\\''") .. "'" end
assert(os.execute('mkdir -p ' .. quote(root)))
helperApp.fs = { tempPath = root, joinPath = function(a, b) return a .. '/' .. b end }
local folder = root .. "/VICE ' $(touch injected) `echo unsafe`"
assert(os.execute('mkdir -p ' .. quote(folder)))
local argumentsPath = root .. '/arguments'
local executable = folder .. '/x64sc'
local fake = assert(io.open(executable, 'wb'))
fake:write('#!/bin/sh\nprintf \'%s\\0\' "$@" > ' .. quote(argumentsPath) .. '\n')
fake:close()
assert(os.execute('chmod +x ' .. quote(executable)))
local allowed = { [executable] = true }
local commands = 0
local environment = setmetatable({
  Helper = Helper,
  extensionPreferences = {},
  app = { fs = { tempPath = root, joinPath = function(a, b) return a .. '/' .. b end,
    isFile = function(path) return allowed[path] == true end } },
  os = { getenv = function() return '/missing:' .. folder end,
    execute = function(command)
      commands = commands + 1
      -- Wait for the fake child only in the test, to read its exact argv:
      -- run the script in this shell, which can wait for it.
      return os.execute((command:gsub('^sh ', '. ', 1)) .. '; wait')
    end }
}, { __index = _G })
-- As init does, the helper module's access goes through the script's own io
-- and os.
Helper.access = { open = io.open, remove = os.remove,
  execute = function(command) return environment.os.execute(command) end }
local launch, find, locate = assert(load(implementation .. '\nreturn launchVICE, findVICEExecutable, locateVICE',
    'VICE launcher', 't', environment))()
assert(find() == executable)
local prgPath = root .. "/picture ' $(touch injected) `echo unsafe`.prg"
assert(launch(prgPath))
local arguments = assert(io.open(argumentsPath, 'rb'))
assert(arguments:read('*a') == '-autostart\0' .. prgPath .. '\0')
arguments:close()
assert(commands == 1)
allowed[executable] = nil
local ok, reason, missing = launch(prgPath)
assert(not ok and reason == 'VICE was not found.' and missing and commands == 1)
allowed[folder .. '/x64'] = true
assert(find() == folder .. '/x64')
allowed[folder .. '/x64'] = nil
allowed[executable] = true
environment.os.execute = function() return nil, 'exit', 1 end
ok, reason, missing = launch(prgPath)
assert(not ok and reason:find('Could not start VICE', 1, true) and not missing)

-- The program the user chose comes before the search, and a choice that
-- does not start is forgotten, so the next launch asks again.
local chosen = root .. '/chosen/x64sc'
allowed[chosen] = true
environment.extensionPreferences.viceExecutable = chosen
assert(find() == chosen)
assert(not launch(prgPath) and environment.extensionPreferences.viceExecutable == nil)
assert(find() == executable)
allowed[chosen] = nil
environment.extensionPreferences.viceExecutable = chosen
assert(find() == executable, 'a chosen program that no longer exists is skipped')

-- Locate VICE: the chosen program is remembered and launches the PRG; Cancel
-- or the unchanged placeholder launches nothing and gives no reason.
local dialogs, choice = {}, nil
environment.Dialog = function(options)
  local dialog = { title = options.title, data = {}, buttons = {} }
  dialogs[#dialogs + 1] = dialog
  function dialog:label() end
  function dialog:newrow() end
  function dialog:file(widget) self.file = widget; self.data[widget.id] = widget.filename end
  function dialog:button(widget) self.buttons[widget.text] = widget end
  function dialog:close() self.closed = true end
  function dialog:show()
    if choice then
      self.data[self.file.id] = choice
      self.buttons['Launch VICE'].onclick()
    else
      self.buttons.Cancel.onclick()
    end
  end
  return dialog
end
environment.extensionPreferences.viceExecutable = nil
allowed[executable] = nil
choice = nil
ok, reason = locate(prgPath)
assert(not ok and reason == nil and dialogs[1].closed and dialogs[1].file.open and dialogs[1].file.filetypes == nil)
choice = dialogs[1].file.filename
ok, reason = locate(prgPath)
assert(not ok and reason == nil and environment.extensionPreferences.viceExecutable == nil)
choice = root .. '/nowhere/x64sc'
ok, reason = locate(prgPath)
assert(not ok and reason:find('does not exist', 1, true) and environment.extensionPreferences.viceExecutable == nil)
choice = executable
allowed[executable] = true
environment.os.execute = function(command)
  commands = commands + 1
  return os.execute((command:gsub('^sh ', '. ', 1)) .. '; wait')
end
local before = commands
assert(locate(prgPath) and commands == before + 1 and environment.extensionPreferences.viceExecutable == executable)

assert(os.execute('rm -rf ' .. quote(root)))

-- Check the action boundary: validation/save must succeed before VICE starts.
local dialogImplementation = assert(source:match('(showExportDialog = function.-)\nshowAdvancedOptions = function'))
local dialog, launches, saves, alerts, locates = nil, 0, 0, 0, 0
local valid, launchSucceeds, viceMissing, locateSucceeds = false, true, false, false
local env = setmetatable({
  bitmapMode = 'Hires', dialogs = { preview = {} }, renderInProgress = false, laced = { intent = false },
  -- The extracted source also defines CRT Monitor Native's docked CRT options.
  live = {},
  canonicalC64Palette = {}, canonicalC64ColorNames = {},
  previewRefreshTimer = { start = function() end },
  defaultExportPath = function(_, kind) assert(kind == true); return '/test.prg' end,
  app = { os = { macos = true }, fs = { fileExtension = function(path) return path:match('%.([^.]*)$') or '' end },
    alert = function() alerts = alerts + 1 end },
  runPRGExport = function(path)
    if path then saves = saves + 1; assert(path == '/test.prg') end
    return { can_export = valid, reason = valid and 'Ready' or 'Color clashes' }
  end,
  launchVICE = function(path)
    assert(path == '/test.prg' and saves > launches)
    launches = launches + 1
    if viceMissing then return false, 'VICE was not found.', true end
    return launchSucceeds, 'Could not start VICE.'
  end,
  locateVICE = function(path)
    assert(path == '/test.prg')
    locates = locates + 1
    return locateSucceeds
  end
}, { __index = _G })
env.Dialog = function(options)
  dialog = { widgets = {}, data = {} }
  for _, method in ipairs({ 'label', 'button', 'shades', 'file' }) do
    dialog[method] = function(self, widget)
      if widget.id then self.widgets[widget.id] = widget end
      if widget.filename then self.data[widget.id] = widget.filename end
    end
  end
  dialog.newrow = function() end
  dialog.separator = function() end
  dialog.repaint = function() end
  dialog.show = function() end
  dialog.modify = function(self, change)
    for key, value in pairs(change) do self.widgets[change.id][key] = value end
  end
  dialog.close = function(self) self.closed = true; options.onclose() end
  return dialog
end
assert(load(dialogImplementation, 'VICE action boundary', 't', env))()
env.showExportDialog({})
assert(not dialog.widgets.save_prg.enabled and not dialog.widgets.save_launch_prg.enabled)
assert(launches == 0 and saves == 0)
valid = true
dialog.widgets.check_prg.onclick()
assert(dialog.widgets.save_prg.enabled and dialog.widgets.save_launch_prg.enabled)
-- A stale successful preflight cannot launch an invalid fresh snapshot.
valid = false
dialog.widgets.save_launch_prg.onclick()
assert(launches == 0 and not dialog.closed)
valid = true
dialog.widgets.check_prg.onclick()
launchSucceeds = false
dialog.widgets.save_launch_prg.onclick()
assert(launches == 1 and alerts == 1 and locates == 0 and not dialog.closed)
assert(dialog.widgets.save_launch_prg.enabled and dialog.widgets.prg_status.text == 'PRG saved; VICE could not be launched.')
-- VICE not found asks for it; cancelling keeps the dialog without an alert.
viceMissing = true
dialog.widgets.save_launch_prg.onclick()
assert(launches == 2 and locates == 1 and alerts == 1 and not dialog.closed)
assert(dialog.widgets.prg_status.text == 'PRG saved; VICE could not be launched.')
locateSucceeds = true
dialog.widgets.save_launch_prg.onclick()
assert(launches == 3 and locates == 2 and alerts == 1 and dialog.closed)
viceMissing, launchSucceeds = false, true
env.showExportDialog({})
dialog.widgets.save_launch_prg.onclick()
assert(launches == 4 and dialog.closed)
env.showExportDialog({})
dialog.widgets.save_prg.onclick()
assert(launches == 4 and dialog.closed)
-- Windows, Linux and unknown hosts have only the standalone PRG action.
-- The mock also rejects attempts to modify a button that was never created.
for _, platform in ipairs({ { windows = true }, { linux = true }, {} }) do
  env.app.os = platform
  local previousSaves, previousLaunches, previousLocates = saves, launches, locates
  valid = false
  env.showExportDialog({})
  assert(not dialog.widgets.save_launch_prg and not dialog.widgets.save_prg.enabled)
  valid = true
  dialog.widgets.check_prg.onclick()
  assert(dialog.widgets.save_prg.enabled and not dialog.widgets.save_launch_prg)
  dialog.widgets.save_prg.onclick()
  assert(dialog.closed and saves == previousSaves + 1)
  assert(launches == previousLaunches and locates == previousLocates)
end
-- MAME stays PNG-only even on macOS.
env.app.os, env.emulation = { macos = true }, 'MAME'
env.showExportDialog({})
assert(not dialog.widgets.save_prg and not dialog.widgets.save_launch_prg)
assert(not dialog.widgets.save_phases, 'MAME has no laced phases')
dialog:close()
-- A laced picture is two bitmaps: Export offers its phases instead of a PRG,
-- asks before replacing either file, and stays open when saving fails.
env.emulation = nil
local phaseSaves, existing, replaceAnswer, saveSucceeds, lastAlert = {}, {}, 1, false, nil
env.laced = {
  intent = true,
  phasePaths = function(path)
    assert(path == '/art-lace1.png')
    return '/art-lace1.png', '/art-lace2.png'
  end,
  savePhases = function(first, second)
    phaseSaves[#phaseSaves + 1] = first .. ' ' .. second
    return saveSucceeds, 'Phases not saved: 17 colors (max 16).'
  end
}
env.defaultExportPath = function(_, kind) assert(kind == 'lace'); return '/art-lace1.png' end
env.app.fs.isFile = function(path) return existing[path] == true end
env.app.fs.fileName = function(path) return (path:match('[^/]*$')) end
env.app.alert = function(options) lastAlert = options; return replaceAnswer end
env.showExportDialog({})
assert(dialog.widgets.save_phases and not dialog.widgets.save_prg and not dialog.widgets.check_prg)
assert(not dialog.widgets.save_launch_prg, 'No PRG for a laced picture, even on macOS')
dialog.widgets.save_phases.onclick()
assert(#phaseSaves == 1 and phaseSaves[1] == '/art-lace1.png /art-lace2.png')
assert(not dialog.closed and lastAlert.text == 'Phases not saved: 17 colors (max 16).')
existing['/art-lace2.png'], replaceAnswer = true, 2
dialog.widgets.save_phases.onclick()
assert(#phaseSaves == 1 and not dialog.closed, 'Cancel keeps both files')
assert(lastAlert.buttons[1] == 'Replace' and lastAlert.text[1]:find('art-lace2.png', 1, true))
replaceAnswer, saveSucceeds = 1, true
dialog.widgets.save_phases.onclick()
assert(#phaseSaves == 2 and dialog.closed)
-- MAME documents are never laced, whatever the last laced state.
env.emulation = 'MAME'
env.showExportDialog({})
assert(not dialog.widgets.save_phases)
print('VICE launch checks passed: macOS discovery, launch and retry, standalone export on all platforms, PNG-only MAME, and laced phase export.')
