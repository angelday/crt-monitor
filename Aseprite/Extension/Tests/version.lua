-- The version, names, and key bindings every package carries agree.
local function read(path)
  local file = assert(io.open(path, 'rb'))
  local text = file:read('*a')
  file:close()
  return text
end
local source = read('Aseprite/Extension/src/crt-monitor.lua')
local keys = read('Aseprite/Extension/src/crt-monitor.aseprite-keys')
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
assert(manifest:find('"name": "crt-monitor"', 1, true))
assert(manifest:find('"displayName": "CRT Monitor"', 1, true))
assert(source:find('id = "C64PictureWorkshop",%s+title = "CRT Monitor%.%.%."'))
assert(not source:find('C64 CRT Monitor', 1, true), 'Use CRT Monitor in the UI')

-- Every default shortcut runs a command the extension registers.
local bindings = 0
for command in keys:gmatch('<key command="(.-)"') do
  assert(source:find('id = "' .. command .. '"', 1, true), command .. ' is registered')
  bindings = bindings + 1
end
assert(bindings > 0, 'The extension binds its shortcuts')

print('Version checks passed: package, monitor, guide, and changelog agree, and every shortcut has its command.')
