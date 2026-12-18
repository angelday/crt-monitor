-- crtdisplaykit-helper.lua's Helper.run on both paths. macOS and Linux run
-- crtdisplaykit through the shell: a fake helper records its exact argv.
-- Windows writes job files for crtdisplaykit-jobs.exe: a Launch that answers
-- them stands in for the runner, and its job format is the one CRTDisplayKit's
-- Cpp/README.md documents.
local function loadHelper(environment)
  return assert(loadfile('Aseprite/Extension/src/crtdisplaykit-helper.lua', 't', environment))()
end

local function quote(value) return "'" .. value:gsub("'", "'\\''") .. "'" end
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
local root = os.tmpname()
os.remove(root)
assert(os.execute('mkdir -p ' .. quote(root)))

-- macOS and Linux: each command runs through the shell with every argument
-- quoted, and a failed command stops the ones after it.
local folder = root .. "/helper ' $(touch injected) `echo unsafe`"
assert(os.execute('mkdir -p ' .. quote(folder)))
local log = root .. '/argv'
local helper = folder .. '/crtdisplaykit'
writeAll(helper, '#!/bin/sh\nprintf \'%s\\0\' "$@" >> ' .. quote(log) .. '\nprintf \'\\n\' >> ' .. quote(log)
    .. '\n[ "$1" != fail ]\n')
assert(os.execute('chmod +x ' .. quote(helper)))
local scripts = root .. '/scripts'
assert(os.execute('mkdir -p ' .. quote(scripts)))
local posixHelper = loadHelper(setmetatable({ app = { fs = { tempPath = scripts,
  joinPath = function(a, b) return a .. '/' .. b end } } }, { __index = _G }))
assert(posixHelper.windows == false)
posixHelper.path = helper
-- Aseprite's permission dialog shows the command on one line, so the commands
-- go to a script and Aseprite is asked to run only that.
local executed = {}
posixHelper.access.execute = function(command)
  executed[#executed + 1] = command
  local ok, kind, code = os.execute(command)
  return ok, kind, code
end
local run = posixHelper.run
local awkward = root .. "/in ' $(touch injected) `echo unsafe` %PATH% & (x).png"
local ok, errors = run({ { '--render', '2x', awkward, 'out.png' }, { awkward, 'indexed.png' } })
assert(ok and #errors == 0)
assert(readAll(log) == '--render\0' .. '2x\0' .. awkward .. '\0out.png\0\n' .. awkward .. '\0indexed.png\0\n',
    readAll(log))
os.remove(log)
ok = run({ { 'fail' }, { 'never' } })
assert(not ok and readAll(log) == 'fail\0\n', 'a failed command stops the next')
assert(not io.open(root .. '/injected', 'rb'), 'nothing in an argument reached the shell')
assert(#executed == 2)
for _, command in ipairs(executed) do
  assert(command:match("^sh '" .. scripts:gsub('%p', '%%%0') .. "/c64%-crt%-monitor%-[%w%-]+%.sh'$"), command)
end
local listing = assert(io.popen('ls -A ' .. quote(scripts)))
assert(listing:read('a') == '', 'the scripts are deleted after they run')
listing:close()

-- Windows: one job file per command, published by a rename and answered in
-- <id>.done, which runHelper reads and deletes.
local jobs = root .. '/temp/crtdisplaykit-jobs'
local launches, received, mode = {}, {}, 'answer'
local function jobFiles()
  local list = {}
  local listing = assert(io.popen('ls -1 ' .. quote(jobs) .. ' 2>/dev/null'))
  for name in listing:lines() do list[#list + 1] = name end
  listing:close()
  table.sort(list)
  return list
end
local windows = setmetatable({
  app = {
    os = { windows = true },
    fs = {
      tempPath = root .. '/temp',
      joinPath = function(...) return table.concat({ ... }, '/') end,
      makeAllDirectories = function(path) assert(os.execute('mkdir -p ' .. quote(path))) end,
      isFile = function(path) return readAll(path) ~= nil end
    },
    command = { Launch = function(options)
      launches[#launches + 1] = options
      if mode == 'blocked' then return end
      for _, name in ipairs(jobFiles()) do
        local id = name:match('^(.*)%.job$')
        if id then
          local job = jobs .. '/' .. id
          local text = readAll(job .. '.job')
          received[#received + 1] = text
          -- The runner's claim moves the job away.
          assert(os.rename(job .. '.job', job .. '.run'))
          if mode == 'answer' then
            local first = text:match('^arg=([^\n]*)')
            local answer = first == 'fail' and 'exit=1\nerr=error: could not decode PNG at x\nerr=second line\nend\n'
                or 'exit=0\nout=wrote: something\nend\n'
            writeAll(job .. '.partial', answer)
            assert(os.rename(job .. '.partial', job .. '.done'))
            os.remove(job .. '.run')
          end
        end
      end
    end }
  },
  os = setmetatable({ execute = function() error('os.execute must not run on Windows') end }, { __index = os })
}, { __index = _G })
local windowsHelper = loadHelper(windows)
assert(windowsHelper.windows == true)
windowsHelper.path = 'C:\\Program Files\\Aseprite\\extensions\\c64-crt-monitor\\bin\\windows\\crtdisplaykit-jobs.exe'
-- Short timeouts, so that the blocked and stalled runners below fail quickly.
windowsHelper.jobStartTimeout, windowsHelper.jobTimeout = 0.05, 0.2
local runJobs = windowsHelper.run
local path = 'C:\\Users\\József Ő\\AppData\\Local\\Temp\\in %PATH% & (x).png'
ok, errors = runJobs({ { '--render', '3x', path, 'C:\\out.png' }, { path, 'C:\\indexed.png' } })
assert(ok and #errors == 0)
assert(#launches == 1 and launches[1].type == 'url' and launches[1].path == windowsHelper.path,
    'one runner started through Launch for both jobs')
assert(received[1] == 'arg=--render\narg=3x\narg=' .. path .. '\narg=C:\\out.png\nend\n', received[1])
assert(received[2] == 'arg=' .. path .. '\narg=C:\\indexed.png\nend\n', received[2])
assert(#jobFiles() == 0, 'answers are read and deleted')

-- Error lines come back from every job, and one failure fails the call.
ok, errors = runJobs({ { 'fail' }, { '--version' } })
assert(not ok and #errors == 2 and errors[1] == 'error: could not decode PNG at x' and errors[2] == 'second line')

-- The scaling restart uses a start job with the program first.
ok = runJobs({ { start = 'C:\\Windows\\powershell.exe', '-NoProfile', '-NonInteractive' } })
assert(ok and received[#received] == 'start=C:\\Windows\\powershell.exe\narg=-NoProfile\narg=-NonInteractive\nend\n',
    received[#received])

-- A job has one argument per line, so a line break is refused before
-- anything is written or started.
local before = #launches
ok, errors = runJobs({ { 'fine' }, { 'two\nlines' } })
assert(not ok and errors[1] == 'CRT Monitor could not write a job for crtdisplaykit-jobs.exe.')
assert(#launches == before and #jobFiles() == 0)

-- A runner that never claims its job, as when security software blocks it,
-- fails after the start timeout and takes its job back.
mode = 'blocked'
ok, errors = runJobs({ { '--version' } })
assert(not ok and errors[1] == 'Windows did not start crtdisplaykit-jobs.exe. Security software may have blocked it.',
    errors[1])
assert(#jobFiles() == 0)

-- A claimed job that is never answered fails after the longer timeout.
mode = 'stalled'
ok, errors = runJobs({ { '--version' } })
assert(not ok and errors[1] == 'crtdisplaykit-jobs.exe did not answer in time.', errors[1])
local left = jobFiles()
assert(#left == 1 and left[1]:match('%.run$'), 'only the stalled runner\'s claim is left')

-- Jobs and restart tickets share one sequence of names, never reused.
local first, second = windowsHelper.uniqueName(), windowsHelper.uniqueName()
assert(first:match('^c64%-crt%-monitor%-%d+%-%x+%-%d+$') and first ~= second)

assert(os.execute('rm -rf ' .. quote(root)))
print('Helper runner checks passed: quoted shell commands that stop at a failure, Windows job files with one runner per call, error lines, start jobs, refused line breaks, and blocked and stalled runners.')
