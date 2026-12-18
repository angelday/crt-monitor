local file = assert(io.open('Aseprite/Extension/src/c64-crt-monitor.lua', 'rb'))
local source = file:read('*a')
file:close()
local implementation = assert(source:match('(local function runPRGExport.-)\nshowExportDialog = function'))
local calls, deleted, writes, command, processed, checks, files = 0, {}, {}, nil, true, {}, {}
local checked, helperSucceeds = {}, true
local environment = setmetatable({
  previewSprite = {}, renderSequence = 0, bitmapMode = 'Multicolor',
  app = { fs = { tempPath = '/tmp', joinPath = function(a, b) return a .. '/' .. b end,
    isFile = function() return true end } },
  -- These presentation/check preferences must never affect export.
  clashCheck = false, presentationScale = 3,
  makeActiveFrameImage = function()
    calls = calls + 1
    return { width = calls == 1 and 160 or 320, height = 200,
      saveAs = function(_, target) writes[#writes + 1] = target end }, 'frame', { 'canonical' }, not processed
  end,
  removeTemporaryFiles = function(...) deleted[#deleted + 1] = {...} end,
  Helper = {
    path = '/crtdisplaykit with spaces',
    run = function(commands) command = commands; return helperSucceeds end,
    loadImage = function(path) return { file = path } end
  },
  C64Bitmap = {
    pictureFromImage = function(image) return { file = image.file } end,
    checkPRG = function(picture, mode, pixelWidth)
      checks[#checks + 1] = { file = picture.file, mode = mode, pixelWidth = pixelWidth }
      return checked.report, checked.encoded
    end,
    prg = function(encoded, border) return 'PRG of ' .. encoded .. ' with border ' .. border end
  },
  io = { open = function(path, mode)
    local written = { path = path, mode = mode }
    files[#files + 1] = written
    return { write = function(self, data) written.data = data; return self end,
      close = function() written.closed = true; return true end }
  end }
}, { __index = _G })
local export = assert(load(implementation .. '\nreturn runPRGExport', 'PRG export', 't', environment))()

-- A check has crtdisplaykit write the frame's canonical indices and checks those; it writes nothing.
checked.report, checked.encoded = { version = 1, mode = 'multicolor', can_export = true, reason = 'Ready' }, 'bytes'
assert(export(nil, 6).can_export)
local firstInput = writes[1].filename
assert(type(writes[1]) == 'table' and writes[1].palette[1] == 'canonical')
assert(#command == 1 and #command[1] == 2 and command[1][1] == firstInput
    and command[1][2] == '/tmp/c64-crt-monitor-prg-1-indexed.pam')
assert(checks[1].file == '/tmp/c64-crt-monitor-prg-1-indexed.pam' and checks[1].mode == 'multicolor'
    and checks[1].pixelWidth == 1)
assert(#files == 0)
-- Explicit dialog mode is retained even if CRT options changed while it was open.
checked.report = { version = 1, mode = 'hires', can_export = true, reason = 'Ready' }
assert(export('/picture with spaces.prg', 9, 'Hires').can_export)
assert(calls == 2 and writes[2].filename ~= firstInput)
assert(checks[2].mode == 'hires' and checks[2].pixelWidth == 2)
assert(#files == 1 and files[1].path == '/picture with spaces.prg' and files[1].mode == 'wb'
    and files[1].data == 'PRG of bytes with border 9' and files[1].closed)
assert(#deleted == 4 and #deleted[4] == 2)
-- A picture that cannot be exported writes nothing and shows the module's reason.
checked.report, checked.encoded = { version = 1, mode = 'hires', can_export = false, reason = 'Color clashes' }, nil
local refused = export('/picture.prg', 0, 'Hires')
assert(not refused.can_export and refused.reason == 'Color clashes' and #files == 1)
-- An unprocessed frame is refused before crtdisplaykit runs.
processed = false
local previous, checkCount = command, #checks
assert(not export(nil, 0).can_export and command == previous and #checks == checkCount)
processed = true
-- A failed mapping or write is reported without the Lua location.
helperSucceeds = false
local failed = export(nil, 0, 'Hires')
assert(not failed.can_export and failed.reason == 'crtdisplaykit could not map the frame to C64 colors.', failed.reason)
helperSucceeds = true
checked.report, checked.encoded = { version = 1, mode = 'hires', can_export = true, reason = 'Ready' }, 'bytes'
environment.io.open = function() return nil, 'denied' end
failed = export('/locked.prg', 0, 'Hires')
assert(not failed.can_export and failed.reason == 'Could not write the PRG. Check the output path.', failed.reason)
assert(#deleted == 12)
print('PRG export checks passed: fresh native capture, indices from crtdisplaykit, mode/layout, palette, border, refusals, failures, and cleanup.')
