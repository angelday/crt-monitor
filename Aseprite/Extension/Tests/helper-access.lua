-- Aseprite asks the user to allow file and command access once per script
-- file, naming the script of the function that called io.open, os.execute, and
-- the rest: debug.getinfo(2, "S") from inside the call. Every such call the
-- helper module makes must come from c64-crt-monitor.lua, so that a new user
-- trusts one script, not two. This runs init and the helper module under their
-- own file names, with fakes that record their caller as Aseprite does.
local monitorPath = 'Aseprite/Extension/src/c64-crt-monitor.lua'
local helperPath = 'Aseprite/Extension/src/crtdisplaykit-helper.lua'
local file = assert(io.open(monitorPath, 'rb'))
local source = file:read('a')
file:close()
local initSource = assert(source:match('(function init%(plugin%).-)\nfunction exit'))

local calls = {}
local function record(kind)
  calls[#calls + 1] = { kind = kind, script = debug.getinfo(3, 'S').source }
end

-- Files the fakes hold: a job's answer, and nothing else.
local files = {}
local function fakeFile(path)
  local written = {}
  return {
    read = function() return files[path] end,
    write = function(_, text) written[#written + 1] = text return true end,
    close = function() if not files[path] then files[path] = table.concat(written) end return true end
  }
end

local env
env = {
  io = {
    open = function(path, mode)
      record('open')
      if mode == 'wb' then return fakeFile(path) end
      if files[path] then return fakeFile(path) end
      return nil, path .. ': No such file or directory'
    end
  },
  os = {
    execute = function() record('execute') return true, 'exit', 0 end,
    remove = function(path) record('remove') files[path] = nil return true end,
    rename = function(from, to)
      record('rename')
      files[to], files[from] = files[from], nil
      return true
    end,
    time = os.time,
    clock = os.clock
  },
  math = math,
  string = string,
  table = table,
  select = select,
  tonumber = tonumber,
  ipairs = ipairs,
  pcall = pcall,
  error = error,
  laced = {},
  app = {
    os = { macos = true },
    fs = {
      tempPath = '/tmp',
      joinPath = function(...) return table.concat({ ... }, '/') end,
      makeAllDirectories = function() record('makeAllDirectories') return true end,
      isFile = function(path) return files[path] ~= nil end
    },
    command = {
      -- The runner claims each job and answers it.
      Launch = function()
        local jobs = {}
        for path in pairs(files) do
          jobs[#jobs + 1] = path:match('^(.*)%.job$')
        end
        for _, job in ipairs(jobs) do
          files[job .. '.job'] = nil
          files[job .. '.done'] = 'exit=0\nend\n'
        end
      end
    }
  }
}
env.dofile = function(path)
  if path:find('crtdisplaykit-helper.lua', 1, true) then
    return assert(loadfile(helperPath, 't', env))()
  end
  return {}
end
assert(load(initSource, '@' .. monitorPath, 't', env))()
env.init({ path = '/extension', preferences = {}, newCommand = function() end })
local Helper = env.Helper
assert(Helper.path == '/extension/bin/macos/crtdisplaykit')

-- macOS and Linux: the shell, then the PAM reader.
assert(Helper.run({ { 'input.png', 'output.pam' } }))
assert(not pcall(Helper.loadImage, '/tmp/missing.pam'))
-- Windows: the job folder, each job's file and rename, and its answer.
Helper.windows = true
assert(Helper.run({ { '--palette', 'palette.pam' } }))

local seen = {}
for _, call in ipairs(calls) do
  seen[call.kind] = true
  assert(call.script == '@' .. monitorPath,
      call.kind .. ' was called from ' .. call.script .. ', which Aseprite would ask the user to trust separately')
end
for _, kind in ipairs({ 'open', 'remove', 'rename', 'execute', 'makeAllDirectories' }) do
  assert(seen[kind], kind .. ' was not exercised')
end

print('Every file and command access of the helper module comes from c64-crt-monitor.lua.')
