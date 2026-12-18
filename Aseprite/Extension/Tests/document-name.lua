local file = assert(io.open('Aseprite/Extension/src/c64-crt-monitor.lua', 'rb'))
local source = file:read('*a')
file:close()
local implementation = assert(source:match('(local function documentName.-)\nlocal function previewSize'))
local env = setmetatable({ app = { fs = { fileName = function(path) return path end } } }, { __index = _G })
local short = assert(load(implementation .. '\nreturn shortDocumentName', 'document name', 't', env))()

-- Setup dialogs show the name in their titles, which set their width: names
-- over 28 characters keep their first 14 and last 11 characters.
assert(short(nil) == 'Untitled' and short({ filename = '' }) == 'Untitled')
assert(short({ filename = 'short.aseprite' }) == 'short.aseprite')
local exact = string.rep('a', 24) .. '.ase'
assert(short({ filename = exact }) == exact)
assert(short({ filename = 'a very long name for the final artwork v12.aseprite' })
    == 'a very long na...12.aseprite')
-- Characters, not bytes, so accented names are not cut inside a character.
local accented = short({ filename = 'József Schaffer - angelday final artwork v12.aseprite' })
assert(accented == 'József Schaffe...12.aseprite' and utf8.len(accented) == 28, accented)
-- A name that is not UTF-8 is shortened by bytes.
local invalid = short({ filename = 'bad\255\254' .. string.rep('x', 40) })
assert(#invalid == 28 and invalid:sub(1, 5) == 'bad\255\254', invalid)
print('Document name checks passed: short names unchanged, long names shortened in the middle by character, other bytes by byte.')
