-- Runs in Aseprite, not plain Lua, with absolute paths:
--   aseprite -b --script-param repo=<repository> --script-param work=<empty folder>
--     --script-param helper=<crtdisplaykit> --script <repository>/Aseprite/Extension/Tests/Aseprite/c64-bitmap-indexed-pam.lua
-- It writes every vector picture as an RGB PNG, has crtdisplaykit write its canonical
-- indices as a PAM, reads that back with crtdisplaykit-helper.lua's Helper.loadImage, and checks
-- c64-bitmap.lua against the vectors on the indices it read. Some pictures also go in
-- Pepto's colors, which crtdisplaykit maps, and one has a transparent pixel. With
-- exported=<folder> instead of helper, it reads the PAMs another crtdisplaykit wrote
-- there, as <name>-indexed.pam, from the RGB PNGs of an earlier run.

local repository, work, helper, exported = app.params.repo, app.params.work, app.params.helper, app.params.exported
assert(repository and work and (helper or exported),
    'pass --script-param repo=<repository>, work=<folder>, and helper=<crtdisplaykit> or exported=<folder>')
local function path(relative) return app.fs.joinPath(repository, relative) end
local C64Bitmap = dofile(path('Aseprite/Extension/src/c64-bitmap.lua'))
local Helper = dofile(path('Aseprite/Extension/src/crtdisplaykit-helper.lua'))
local Vectors = dofile(path('Aseprite/Extension/Tests/Support/c64-bitmap-vectors.lua'))
local vectors = Vectors.load(path('Aseprite/Extension/Tests/Vectors/c64-bitmap.json'))

local function colorBytes(hexColors)
  local colors = {}
  for index, hex in ipairs(hexColors) do
    colors[index - 1] = string.char(tonumber(hex:sub(1, 2), 16), tonumber(hex:sub(3, 4), 16),
        tonumber(hex:sub(5, 6), 16), 255)
  end
  colors[16] = string.char(0, 0, 0, 0)
  return colors
end
-- crtdisplaykit's canonical palette, which it recognizes without mapping.
local canonical = colorBytes { '000000', 'ffffff', 'af3c58', '7ef3d6', 'aa40f5', '62d532', '2c3dec', 'ffff46',
  'b7631e', '775300', 'ee7b95', '626262', '949494', 'b7ff86', '7385ff', 'cdcdcd' }
local pepto = colorBytes { '000000', 'ffffff', '813338', '75cec8', '8e3c97', '56ac4d', '2e2c9b', 'edf171',
  '8e5029', '553800', 'c46c71', '4a4a4a', '7b7b7b', 'a9ff9f', '706deb', 'b2b2b2' }

local function writeRGB(file, picture, colors)
  local image = Image(ImageSpec { width = picture.width, height = picture.height, colorMode = ColorMode.RGB })
  assert(image.rowStride == picture.width * 4, 'unexpected RGB row stride')
  local pixels = {}
  for offset, index in ipairs(picture.indices) do pixels[offset] = colors[index] end
  image.bytes = table.concat(pixels)
  image:saveAs(file)
end

local function export(input, output)
  local command = '"' .. helper .. '" "' .. input .. '" "' .. output .. '"'
  -- cmd.exe drops the first and last quote of a command that starts with one.
  if app.os.windows then
    command = '"' .. command .. ' >NUL 2>&1"'
  else
    command = command .. ' >/dev/null 2>&1'
  end
  return os.execute(command)
end

local written, readTime = 0, 0
local function readBack(name, picture, colors)
  local input = app.fs.joinPath(work, name .. '.png')
  local output = app.fs.joinPath(exported or work, name .. '-indexed.pam')
  if helper then
    writeRGB(input, picture, colors or canonical)
    os.remove(output)
    assert(export(input, output) and app.fs.isFile(output), name .. ': crtdisplaykit wrote no indexed PAM')
  end
  local started = os.clock()
  local read = C64Bitmap.pictureFromImage(Helper.loadImage(output))
  readTime = readTime + os.clock() - started
  written = written + 1
  assert(read.width == picture.width and read.height == picture.height, name .. ': size')
  for offset, index in ipairs(picture.indices) do
    if read.indices[offset] ~= index then
      error(name .. ': pixel ' .. offset - 1 .. ' reads as ' .. tostring(read.indices[offset])
          .. ', expected ' .. index, 0)
    end
  end
  return read
end

local results = {}
local function step(label, run)
  local ok, detail = pcall(run)
  results[#results + 1] = (ok and 'PASS  ' or 'FAIL  ') .. label .. (detail and '  (' .. tostring(detail) .. ')' or '')
  return ok
end

step('vectors through crtdisplaykit and Helper.loadImage', function()
  return Vectors.check(C64Bitmap, vectors, readBack) .. ' checks on ' .. written .. ' pictures'
end)
step("Pepto's colors come back as canonical indices", function()
  local sixteen
  for _, case in ipairs(vectors.analysis_cases) do
    if case.name == 'sixteen colors' then sixteen = Vectors.picture(case.picture) end
  end
  readBack('pepto-sixteen', sixteen, pepto)
  local multicolor = vectors.prg_cases[7]
  assert(multicolor.name == 'multicolor, logical')
  local picture = readBack('pepto-multicolor', Vectors.prgPicture(vectors, multicolor), pepto)
  local report = C64Bitmap.checkPRG(picture, 'multicolor', 1)
  assert(Vectors.same(report, multicolor.report))
end)
step('a transparent pixel comes back as index 16 and is refused', function()
  local picture = readBack('transparent', { width = 4, height = 2, indices = { 0, 1, 2, 3, 16, 5, 6, 7 } })
  assert(not C64Bitmap.isOpaque(picture))
  assert(C64Bitmap.checkPRG(picture, 'multicolor', 1).reason
      == 'PRG input must be opaque; resolve transparent pixels before export.')
  local ok, message = pcall(C64Bitmap.multicolorReport, picture, 2)
  assert(not ok and message:find('cannot analyze an image with transparency', 1, true))
end)
step("the module's speed in Aseprite's Lua", function()
  local picture = Vectors.prgPicture(vectors, vectors.prg_cases[8])
  local started = os.clock()
  C64Bitmap.multicolorReport(picture, 2)
  local report = os.clock() - started
  started = os.clock()
  local _, encoded = C64Bitmap.checkPRG(picture, 'multicolor', 2)
  C64Bitmap.prg(encoded, 0)
  local prg = os.clock() - started
  return ('320x200 multicolor report %.0f ms, PRG check and file %.0f ms, reading indices %.0f ms on average')
      :format(report * 1000, prg * 1000, readTime * 1000 / written)
end)

print('c64-bitmap.lua in Aseprite ' .. tostring(app.version) .. ' on ' .. (app.os.windows and 'Windows'
    or app.os.macos and 'macOS' or 'Linux') .. ', indexed PAMs from ' .. (helper or exported))
for _, line in ipairs(results) do print(line) end
