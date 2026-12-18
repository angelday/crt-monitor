-- The packaging script flips one flag line and filters marked key bindings;
-- these checks keep the source in the shape it expects.
local function read(path)
  local file = assert(io.open(path, 'rb'))
  local text = file:read('*a')
  file:close()
  return text
end
local source = read('Aseprite/Extension/src/c64-crt-monitor.lua')
local keys = read('Aseprite/Extension/src/c64-crt-monitor.aseprite-keys')
local manifest = read('Aseprite/Extension/src/package.json')
local version = assert(manifest:match('"version":%s*"([^"]+)"'))
local guide = read('Aseprite/Extension/README.txt')
assert(source:match('local extensionVersion = "([^"]+)"') == version, 'Monitor and About version')
-- Both may carry the release date: "Version 2.0, released 2026-12-16" and
-- "2.0 (2026-12-16)", the same date in both.
local escaped = (version:gsub('%p', '%%%0'))
local date = '(%d%d%d%d%-%d%d%-%d%d)'
local headerDate = ('\n' .. guide):match('\nCRT Monitor for Aseprite\nVersion ' .. escaped .. ', released ' .. date .. '\n')
assert(headerDate or ('\n' .. guide):find('\nCRT Monitor for Aseprite\nVersion ' .. escaped .. '\n'),
    'Customer guide version after the optional title screen')
local changelogDate = guide:match('Changelog\n=========\n\n' .. escaped .. ' %(' .. date .. '%)\n')
assert(changelogDate or guide:find('Changelog\n=========\n\n' .. version .. '\n', 1, true), 'Latest changelog version')
assert(headerDate == changelogDate, 'The header and the changelog give the same release date')
assert(manifest:find('"name": "c64-crt-monitor"', 1, true))
assert(manifest:find('"displayName": "CRT Monitor"', 1, true))
assert(source:find('id = "C64PictureWorkshop",%s+title = "CRT Monitor%.%.%."'))
assert(not source:find('C64 CRT Monitor', 1, true), 'Use CRT Monitor in the UI')
local angeldayCommands = { 'C64ToggleSwitchLayer', 'C64ToggleUntouchedCellsLayer' }

local _, flags = source:gsub('\nlocal angeldayFeatures = false\n', '')
assert(flags == 1, 'Exactly one release-default angelday flag line')
assert(not source:find('\nlocal angeldayFeatures = true', 1, true), 'The source never enables angelday features')

-- A personal archive copied to another OS must stop before command registration.
local prefix = assert(source:match('^(.-)local authorWebsite'))
local function startup(personal, platform)
  local code = prefix:gsub('local angeldayFeatures = false', 'local angeldayFeatures = ' .. tostring(personal))
  local env = { app = { apiVersion = 25, isUIAvailable = true, os = platform,
    alert = function(message) return message end } }
  return assert(load(code .. 'return "ready"', 'CRT Monitor startup', 't', env))()
end
assert(startup(true, { macos = true }) == 'ready')
for _, platform in ipairs({ { windows = true }, { linux = true }, {} }) do
  assert(startup(true, platform):find('CRTMonitor.aseprite-extension', 1, true))
  assert(startup(false, platform) == 'ready')
end
assert(startup(false, { macos = true }) == 'ready')

-- angelday commands are registered only inside the angelday guard.
local guarded = assert(source:match('function init%(plugin%).-\n  if angeldayFeatures then\n(.-)\n  end\nend\n'), 'angelday command block')
for _, command in ipairs(angeldayCommands) do
  assert(guarded:find('id = "' .. command .. '"', 1, true), command .. ' is registered in the angelday block')
  local _, total = source:gsub('id = "' .. command .. '"', '')
  assert(total == 1, command .. ' is registered nowhere else')
end
assert(source:find('function updateUntouchedCellsLayer%(sprite, frameNumber, pixelsOnly%)\n  if not angeldayFeatures'),
    'Untouched cells never update in release builds')

-- Release packaging removes every marked binding and nothing else.
local releaseKeys = {}
for line in keys:gmatch('[^\n]+') do
  local angelday = line:find('<!-- angelday -->', 1, true) ~= nil
  local namesAngeldayCommand = false
  for _, command in ipairs(angeldayCommands) do
    if line:find('"' .. command .. '"', 1, true) then namesAngeldayCommand = true end
  end
  assert(angelday == namesAngeldayCommand, 'angelday marker matches angelday command: ' .. line)
  if not angelday then releaseKeys[#releaseKeys + 1] = line end
end
local release = table.concat(releaseKeys, '\n')
assert(release:find('C64PictureWorkshop', 1, true) and release:find('C64ToggleClashLayer', 1, true),
    'Release keeps the public bindings')

print('angelday build checks passed: macOS-only personal build, release-default flag, guarded commands and updates, marked angelday bindings.')
