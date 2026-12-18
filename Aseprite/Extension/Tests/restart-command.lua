-- prepareRestart on macOS and Linux. Aseprite's permission dialog shows the
-- command it is asked to run on one line, so it must be no more than
-- sh '<script>' "$PPID". The script's watcher waits for Aseprite, which started
-- the shell, to exit, and starts it again if the ticket says restart. A child
-- Lua process stands in for Aseprite: this file runs itself as that child.
local monitorPath = 'Aseprite/Extension/src/c64-crt-monitor.lua'
local helperPath = 'Aseprite/Extension/src/crtdisplaykit-helper.lua'
local function quote(value) return "'" .. value:gsub("'", "'\\''") .. "'" end
local function exists(path)
  local handle = io.open(path, 'rb')
  if handle then handle:close() end
  return handle ~= nil
end
local function readAll(path)
  local handle = io.open(path, 'rb')
  if not handle then return nil end
  local text = handle:read('a')
  handle:close()
  return text
end
local function writeAll(path, text)
  local handle = assert(io.open(path, 'wb'))
  handle:write(text)
  handle:close()
end

if arg[1] == 'child' then
  local mode, root, ticket = arg[2], arg[3], arg[4]
  local source = assert(readAll(monitorPath))
  local implementation = assert(source:match('(local function prepareRestart%(ticket%).-\nend)\n\nlocal function restartAseprite'))
  local Helper = assert(loadfile(helperPath, 't', setmetatable({ app = { fs = { tempPath = root,
    joinPath = function(a, b) return a .. '/' .. b end } } }, { __index = _G })))()
  Helper.access.execute = function(command)
    writeAll(root .. '/executed', command)
    local ok, kind, code = os.execute(command)
    return ok, kind, code
  end
  local env = setmetatable({ Helper = Helper,
    app = { fs = { appPath = root .. '/aseprite', isFile = exists } } }, { __index = _G })
  local prepareRestart = assert(load(implementation .. '\nreturn prepareRestart', 'restart', 't', env))()
  assert(prepareRestart(ticket), 'the restart was not armed')
  assert(exists(ticket), 'arming creates the ticket')
  if mode == 'restart' then
    -- restartAseprite writes this once Aseprite's Exit has completed.
    writeAll(ticket, 'restart')
  else
    -- A canceled quit deletes the ticket, which stops the watcher.
    os.remove(ticket)
  end
  return
end

local function wait(condition)
  for _ = 1, 50 do
    if condition() then return true end
    os.execute('sleep 0.1')
  end
  return condition()
end

local root = os.tmpname()
os.remove(root)
root = root .. " it's $(here)"
assert(os.execute('mkdir -p ' .. quote(root)))
local marker = root .. '/started'
writeAll(root .. '/aseprite', '#!/bin/sh\necho started > ' .. quote(marker) .. '\n')
assert(os.execute('chmod +x ' .. quote(root .. '/aseprite')))
local ticket = root .. '/c64-crt-monitor-test.restart'
local function runChild(mode)
  assert(os.execute(quote(arg[-1]) .. ' ' .. quote(arg[0]) .. ' child ' .. mode .. ' ' .. quote(root) .. ' '
      .. quote(ticket)))
end

runChild('restart')
assert(wait(function() return exists(marker) end), 'the watcher started Aseprite again after it quit')
assert(wait(function() return not exists(ticket) end), 'the watcher deletes the ticket')
local executed = readAll(root .. '/executed')
assert(executed:match("^sh '" .. root:gsub("'", "'\\''"):gsub('%p', '%%%0')
    .. "/c64%-crt%-monitor%-[%w%-]+%.sh' \"%$PPID\"$"), executed)

os.remove(marker)
runChild('cancel')
os.execute('sleep 0.5')
assert(not exists(marker) and not exists(ticket), 'a canceled quit does not restart Aseprite')

local listing = assert(io.popen('ls -A ' .. quote(root)))
local left = listing:read('a')
listing:close()
assert(left == 'aseprite\nexecuted\n', 'the scripts are deleted after they run: ' .. left)
assert(os.execute('rm -rf ' .. quote(root)))

print('Restart checks passed: Aseprite runs only sh and the script, which restarts it after Exit and not after a canceled quit.')
