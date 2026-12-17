-- Runs crtdisplaykit, the CRTDisplayKit command-line tool the extension bundles,
-- and reads its outputs. init loads this module and sets path to each system's
-- helper: the tool itself on macOS and Linux, crtdisplaykit-jobs.exe on Windows.
--
-- macOS and Linux run crtdisplaykit through the shell. On Windows, os.execute
-- opens a console window for every command and garbles non-ASCII paths, so
-- each command becomes a job file for crtdisplaykit-jobs.exe, a runner with no
-- window that Aseprite's Launch command starts; CRTDisplayKit's Cpp/README.md
-- describes the jobs. Either way Aseprite waits for the answer, as os.execute
-- does. A coroutine could wait without blocking, but Aseprite calls a dialog's
-- handlers in the Lua thread that built the dialog, and the code after a
-- render builds the monitor's dialogs.

local Helper = {
  path = nil,
  windows = app.os and app.os.windows or false,
  -- A runner that has claimed no job by then did not start; security software
  -- can block it. A claimed job can take longer. In seconds.
  jobStartTimeout = 8,
  jobTimeout = 60,
  -- Aseprite asks the user to allow file and command access once per script
  -- file, and counts each call against the script whose function made it.
  -- init replaces these with functions of c64-crt-monitor.lua, so that a new
  -- user trusts one script rather than two. These defaults serve the tests.
  access = {
    open = function(path, mode) return io.open(path, mode) end,
    remove = function(path) return os.remove(path) end,
    rename = function(from, to) return os.rename(from, to) end,
    execute = function(command) return os.execute(command) end,
    makeAllDirectories = function(path) return app.fs.makeAllDirectories(path) end
  }
}

local namePrefix = string.format("c64-crt-monitor-%d-%06x", os.time(), math.random(0, 0xffffff))
local nameSequence = 0

-- A name no other file of this session or another Aseprite uses, for a job or
-- a restart ticket.
function Helper.uniqueName()
  nameSequence = nameSequence + 1
  return namePrefix .. "-" .. nameSequence
end

function Helper.shellQuote(value)
  return "'" .. string.gsub(value, "'", "'\\''") .. "'"
end

function Helper.commandSucceeded(ok, kind, code)
  if ok == true then
    return true
  end

  return ok == 0 or (kind == "exit" and code == 0)
end

local function readAnswer(path)
  local file = Helper.access.open(path, "rb")
  if not file then return nil end
  local text = file:read("a")
  file:close()
  -- The runner renames each answer into place whole.
  if not text or not text:find("\nend\n$") then return nil end
  Helper.access.remove(path)
  local answer = { errors = {} }
  for line in text:gmatch("[^\n]+") do
    local key, value = line:match("^(%a+)=(.*)$")
    if key == "exit" then
      answer.status = tonumber(value)
    elseif key == "err" then
      answer.errors[#answer.errors + 1] = value
    end
  end
  return answer
end

local function runJobs(commands)
  local folder = app.fs.joinPath(app.fs.tempPath, "crtdisplaykit-jobs")
  Helper.access.makeAllDirectories(folder)
  local jobs = {}
  local function withdraw()
    for _, job in ipairs(jobs) do
      Helper.access.remove(job .. ".job")
    end
  end
  for _, command in ipairs(commands) do
    local job = app.fs.joinPath(folder, Helper.uniqueName())
    local lines = {}
    local valid = not (command.start and command.start:find("[\r\n]"))
    if command.start then
      lines[1] = "start=" .. command.start
    end
    for _, argument in ipairs(command) do
      -- A job has one argument per line.
      valid = valid and not argument:find("[\r\n]")
      lines[#lines + 1] = "arg=" .. argument
    end
    lines[#lines + 1] = "end\n"
    local file = valid and Helper.access.open(job .. ".tmp", "wb")
    local written = file and file:write(table.concat(lines, "\n"))
    local closed = file and file:close()
    -- The rename publishes the whole job at once.
    if not written or not closed or not Helper.access.rename(job .. ".tmp", job .. ".job") then
      Helper.access.remove(job .. ".tmp")
      withdraw()
      return false, { "CRT Monitor could not write a job for crtdisplaykit-jobs.exe." }
    end
    jobs[#jobs + 1] = job
  end

  app.command.Launch { type = "url", path = Helper.path }
  -- Lua cannot sleep. On Windows os.clock measures wall time.
  local started = os.clock()
  local answers, pending = {}, #jobs
  while pending > 0 do
    for index, job in ipairs(jobs) do
      if not answers[index] then
        answers[index] = readAnswer(job .. ".done")
        if answers[index] then pending = pending - 1 end
      end
    end
    if pending > 0 then
      local waited = os.clock() - started
      local unclaimed = true
      for _, job in ipairs(jobs) do
        if not app.fs.isFile(job .. ".job") then unclaimed = false break end
      end
      if (unclaimed and waited > Helper.jobStartTimeout) or waited > Helper.jobTimeout then
        withdraw()
        return false, { unclaimed
            and "Windows did not start crtdisplaykit-jobs.exe. Security software may have blocked it."
            or "crtdisplaykit-jobs.exe did not answer in time." }
      end
      local resume = os.clock() + 0.002
      repeat until os.clock() >= resume
    end
  end

  local succeeded, errors = true, {}
  for _, answer in ipairs(answers) do
    succeeded = succeeded and answer.status == 0
    for _, line in ipairs(answer.errors) do
      errors[#errors + 1] = line
    end
  end
  return succeeded, errors
end

-- Runs a shell script on macOS or Linux and returns whether it succeeded.
-- Aseprite's permission dialog shows the command it is asked to run on one
-- line, and a command wider than the screen pushes the dialog's buttons out of
-- reach. So the script goes to a temporary file, and Aseprite runs
-- sh '<file>' followed by words, which reach the shell as they are: the
-- script reads them as $1 and on.
function Helper.shell(script, ...)
  local path = app.fs.joinPath(app.fs.tempPath, Helper.uniqueName() .. ".sh")
  local file = Helper.access.open(path, "wb")
  local written = file and file:write(script)
  local closed = file and file:close()
  if not written or not closed then
    if file then Helper.access.remove(path) end
    return false
  end
  local words = { "sh", Helper.shellQuote(path) }
  for index = 1, select("#", ...) do
    words[#words + 1] = select(index, ...)
  end
  local executed, ok, kind, code = pcall(Helper.access.execute, table.concat(words, " "))
  Helper.access.remove(path)
  return executed and Helper.commandSucceeded(ok, kind, code)
end

-- Runs crtdisplaykit once for each command, a list of its arguments, and
-- returns whether every command succeeded and the error lines they wrote,
-- which only Windows collects. On Windows, a command with a start field starts
-- that program with the arguments instead.
function Helper.run(commands)
  if Helper.windows then
    return runJobs(commands)
  end
  local shellCommands = {}
  for _, command in ipairs(commands) do
    local words = { Helper.shellQuote(Helper.path) }
    for _, argument in ipairs(command) do
      words[#words + 1] = Helper.shellQuote(argument)
    end
    shellCommands[#shellCommands + 1] = table.concat(words, " ")
  end
  return Helper.shell(table.concat(shellCommands, " && ") .. "\n"), {}
end

-- crtdisplaykit writes its outputs here as PAMs, which this reads itself:
-- Image{fromFile} runs Aseprite's Open File command, which adds every file it
-- opens to Recent Files. A PAM is a text header, then the samples, top row
-- first, uncompressed. Renders and palettes are RGBA, which an RGB image holds
-- in the same byte order, and sRGB, as the PNGs were tagged. Indexed outputs
-- are one canonical index per pixel, 16 for a transparent pixel.
function Helper.loadImage(path)
  local file = Helper.access.open(path, "rb")
  local data = file and file:read("a")
  if file then file:close() end
  local headerEnd = data and select(2, data:find("\nENDHDR\n", 1, true))
  local header = headerEnd and data:sub(1, headerEnd) or ""
  local width = tonumber(header:match("\nWIDTH (%d+)\n"))
  local height = tonumber(header:match("\nHEIGHT (%d+)\n"))
  local depth = tonumber(header:match("\nDEPTH (%d+)\n"))
  if header:sub(1, 3) ~= "P7\n" or not header:find("\nMAXVAL 255\n", 1, true)
      or not width or not height or width < 1 or height < 1 or (depth ~= 1 and depth ~= 4)
      or #data - headerEnd ~= width * height * depth then
    error("crtdisplaykit did not write a readable PAM at " .. path, 0)
  end
  local spec = ImageSpec {
    width = width,
    height = height,
    colorMode = depth == 4 and ColorMode.RGB or ColorMode.INDEXED
  }
  if depth == 4 then spec.colorSpace = ColorSpace { sRGB = true } end
  local image = Image(spec)
  local rowBytes = width * depth
  if image.rowStride == rowBytes then
    image.bytes = data:sub(headerEnd + 1)
  else
    -- Aseprite can align its rows; it does not pad them today.
    local rows, padding = {}, string.rep("\0", image.rowStride - rowBytes)
    for y = 0, height - 1 do
      local start = headerEnd + 1 + y * rowBytes
      rows[y + 1] = data:sub(start, start + rowBytes - 1) .. padding
    end
    image.bytes = table.concat(rows)
  end
  return image
end

return Helper
