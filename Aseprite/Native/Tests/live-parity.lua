-- Drives the CRT Monitor extension in a CRT Monitor Native build, headless, through each picture rule twice: live
-- (CRTMonitor in process), then the helper's path, and compares what each produced. run-live-parity.sh runs it;
-- by hand, with absolute paths:
--   aseprite -b --script-param plugin=<extension folder with bin/macos/crtdisplaykit>
--     --script-param capture=<empty folder> --script-param picture=<a 320x200 C64 picture> --script live-parity.lua
local realApp = app
app = setmetatable({ isUIAvailable = true }, {
  __index = function(_, k) return realApp[k] end,
  __newindex = function(_, k, v) realApp[k] = v end
})
local pluginDir = app.params.plugin
local captureDir = app.params.capture
local picturePath = app.params.picture
-- The plugin's palPixelAspect.
local PAL_PIXEL_ASPECT = string.unpack("f", string.pack("f", 0.93650794))

-- A recording Dialog stand-in.
local windows = {}
local widgetKinds = {}
for _, kind in ipairs { "button", "check", "combobox", "label", "newrow", "separator", "slider", "entry", "number",
    "radio", "color", "shades", "file", "canvas", "tab", "endtabs", "image", "column", "endcolumn" } do
  widgetKinds[kind] = true
end
local function newDialog(spec)
  local dlg = { spec = spec, title = spec and spec.title, values = {}, widgets = {}, order = {}, monitorCalls = {} }
  local methods = {}
  function methods.show(self) windows[#windows + 1] = self; self.shown = true; return self end
  function methods.close(self)
    if self.closed then return end
    self.closed = true
    if spec and spec.onclose then spec.onclose() end
  end
  function methods.repaint(self) self.repaints = (self.repaints or 0) + 1 end
  function methods.modify(self, opt)
    local w = self.widgets[opt.id]
    assert(w, "modify of a missing widget " .. tostring(opt.id))
    for k, v in pairs(opt) do w[k] = v end
    if opt.selected ~= nil then self.values[opt.id] = opt.selected end
    if opt.option ~= nil then self.values[opt.id] = opt.option end
    if opt.value ~= nil then self.values[opt.id] = opt.value end
    return self
  end
  function methods.crtmonitor(self, opt)
    self.monitorCalls[#self.monitorCalls + 1] = opt
    if not self.widgets[opt.id] then
      self.widgets[opt.id] = opt
      self.order[#self.order + 1] = opt
    end
    return self
  end
  local function record(kind)
    return function(self, opt)
      if type(opt) ~= "table" then return self end
      opt.kind = kind
      self.order[#self.order + 1] = opt
      local key = opt.id or opt.text
      if key then self.widgets[key] = opt end
      if opt.id then
        local v = opt.selected
        if v == nil then v = opt.option end
        if v == nil then v = opt.value end
        if v == nil and kind == "entry" then v = opt.text end
        self.values[opt.id] = v
      end
      return self
    end
  end
  return setmetatable(dlg, {
    __index = function(t, k)
      if k == "data" then
        local d = {}
        for key, v in pairs(t.values) do d[key] = v end
        return d
      elseif k == "bounds" then
        return rawget(t, "_bounds") or Rectangle(0, 0, 100, 100)
      elseif k == "sizeHint" then
        return Size(100, 100)
      end
      if methods[k] then return methods[k] end
      if widgetKinds[k] then return record(k) end
      return nil
    end,
    __newindex = function(t, k, v)
      if k == "bounds" then rawset(t, "_bounds", v) else rawset(t, k, v) end
    end
  })
end
Dialog = newDialog

-- A GraphicsContext stand-in that accepts every call.
local function fakeContext(log)
  return setmetatable({ width = 800, height = 600 }, {
    __index = function(_, k)
      return function(_, ...) log[#log + 1] = k end
    end
  })
end

-- The helper runs for real; every file it reads or writes is copied aside.
local realExecute = os.execute
local helperCalls, lastHelper, helperScripts = 0, {}, {}
local function copyFile(from, to)
  local input = io.open(from, "rb")
  if not input then return false end
  local data = input:read("a")
  input:close()
  local output = assert(io.open(to, "wb"))
  output:write(data)
  output:close()
  return true
end
os.execute = function(command)
  helperCalls = helperCalls + 1
  local scriptPath = command:match("^sh '([^']+)'")
  local script = ""
  if scriptPath then
    local f = io.open(scriptPath, "rb")
    if f then script = f:read("a"); f:close() end
  end
  local ok, kind, code = realExecute(command)
  io.stderr:write("HELPER ", script:gsub("\n", " "), "\n", debug.traceback("", 2):gsub("\n", " | "), "\n")
  lastHelper = { script = script }
  helperScripts[helperCalls] = script
  for quoted in script:gmatch("'([^']*)'") do
    for _, suffix in ipairs { "input.png", "output.pam", "indexed.pam" } do
      if quoted:sub(-#suffix) == suffix then
        local copy = app.fs.joinPath(captureDir, "helper-" .. helperCalls .. "-" .. suffix)
        if copyFile(quoted, copy) then lastHelper[suffix] = copy end
      end
    end
  end
  return ok, kind, code
end

-- Records what each live render asked CRTMonitor for.
local native = assert(CRTMonitor, "CRTMonitor is missing: this Aseprite was built without the live monitor")
local liveCapture = {}
local recording = {
  version = native.version,
  source = function(...)
    local image, raw, reason, detail = native.source(...)
    liveCapture = { source = Image(image), raw = raw, reason = reason, detail = detail and Image(detail) }
    return image, raw, reason, detail
  end,
  render = function(image, options, palette)
    local rendered = native.render(image, options, palette)
    liveCapture.rendered = Image(rendered)
    liveCapture.options = options
    return rendered
  end,
  palette = function(...) return native.palette(...) end,
  indexed = function(image, palette)
    local indexed = native.indexed(image, palette)
    liveCapture.indexed = Image(indexed)
    return indexed
  end
}
CRTMonitor = recording

dofile(app.fs.joinPath(pluginDir, "c64-crt-monitor.lua"))
local commands = {}
init { path = pluginDir, preferences = {}, newCommand = function(_, spec) commands[spec.id] = spec end }

-- Image helpers.
local function rgbaOf(sprite)
  local image = Image(sprite.width, sprite.height, ColorMode.RGB)
  image:drawSprite(sprite, 1)
  return image
end
local function loadPNG(path)
  local active = app.sprite
  local sprite = Sprite { fromFile = path }
  local image = rgbaOf(sprite)
  sprite:close()
  if active then app.sprite = active end
  return image
end
local function readPAM(path)
  local f = assert(io.open(path, "rb"))
  local data = f:read("a")
  f:close()
  local headerEnd = select(2, data:find("\nENDHDR\n", 1, true))
  local header = data:sub(1, headerEnd)
  return {
    width = tonumber(header:match("\nWIDTH (%d+)\n")),
    height = tonumber(header:match("\nHEIGHT (%d+)\n")),
    depth = tonumber(header:match("\nDEPTH (%d+)\n")),
    bytes = data:sub(headerEnd + 1)
  }
end
local function rowBytes(image, bytesPerPixel)
  local stride, width, rows = image.rowStride, image.width * bytesPerPixel, {}
  local bytes = image.bytes
  if stride == width then return bytes end
  for y = 0, image.height - 1 do rows[#rows + 1] = bytes:sub(y * stride + 1, y * stride + width) end
  return table.concat(rows)
end
-- Channel statistics between two byte strings of equal length.
local function compareBytes(a, b)
  assert(#a == #b, string.format("sizes differ: %d vs %d", #a, #b))
  local max, over1, sum = 0, 0, 0
  for i = 1, #a do
    local d = math.abs(a:byte(i) - b:byte(i))
    if d > max then max = d end
    if d > 1 then over1 = over1 + 1 end
    sum = sum + d
  end
  return { max = max, over1 = over1 / #a, mean = sum / #a, count = #a }
end
local function pixelsEqual(a, b)
  if a.width ~= b.width or a.height ~= b.height then
    return false, string.format("%dx%d vs %dx%d", a.width, a.height, b.width, b.height)
  end
  for y = 0, a.height - 1 do
    for x = 0, a.width - 1 do
      local p, q = a:getPixel(x, y), b:getPixel(x, y)
      if p ~= q then
        return false, string.format("pixel %d,%d: %08x vs %08x", x, y, p, q)
      end
    end
  end
  return true
end

local function monitorWindow()
  for index = #windows, 1, -1 do
    local w = windows[index]
    if not w.closed and w.title and (w.title:find("^CRT Monitor v") or w.title:find("^CRT Monitor Native v")) then
      return w
    end
  end
end
local function infoLines()
  local monitor = assert(monitorWindow(), "no monitor window")
  monitor.widgets["Document Info"].onclick()
  local info
  for index = #windows, 1, -1 do
    if not windows[index].closed and windows[index].title == "CRT Monitor - Document Info" then
      info = windows[index]
      break
    end
  end
  assert(info, "no Document Info window")
  local lines = {}
  for index = 1, 7 do
    local label = info.widgets["info_" .. index]
    if label and label.text ~= "" then lines[#lines + 1] = label.text end
  end
  return table.concat(lines, " | ")
end
local function clashLayerImage(sprite)
  for _, layer in ipairs(sprite.layers) do
    if layer.name:lower() == "color clashes" then
      local cel = layer:cel(1)
      if not cel then return "empty layer" end
      local image = Image(sprite.width, sprite.height, ColorMode.RGB)
      image:drawImage(cel.image, cel.position)
      return image
    end
  end
  return nil
end
local function classicCanvasImage(monitor)
  for _, widget in ipairs(monitor.order) do
    if widget.kind == "canvas" and widget.width and not widget.id then
      local drawn
      local context = setmetatable({}, {
        __index = function(_, k)
          if k == "drawImage" then return function(_, image) drawn = drawn or Image(image) end end
          return function() end
        end,
        __newindex = function() end
      })
      widget.onpaint { context = context }
      return drawn
    end
  end
end

local function setProfile(sprite, monitor)
  -- Opening and closing the helper's input PNG leaves no active document for transactions.
  app.sprite = sprite
  local profile = { schema = 2, usesTransparency = monitor.managedPalette == true }
  for key, value in pairs(monitor) do profile[key] = value end
  app.transaction("Test profile", function()
    sprite.properties("jozsefschaffer/c64-picture-workshop", profile)
  end)
end

local results, failures = {}, 0
local function check(name, ok, detail)
  results[#results + 1] = (ok and "PASS " or "FAIL ") .. name .. (detail and (": " .. detail) or "")
  io.stderr:write(results[#results], "\n")
  if not ok then failures = failures + 1 end
end

-- One case: open the monitor live, refresh it live, then refresh it through the helper and compare.
local runCaseBody
local function runCase(name, sprite, profile, expect)
  local ok, failure = xpcall(runCaseBody, function(e) return debug.traceback(tostring(e), 2) end,
      name, sprite, profile, expect)
  if not ok then check(name .. " ran", false, failure) end
end
runCaseBody = function(name, sprite, profile, expect)
  expect = expect or {}
  io.stderr:write("TRACE ", name, " profile\n")
  setProfile(sprite, profile)
  io.stderr:write("TRACE ", name, " site\n")
  app.sprite = sprite
  CRTMonitor = recording
  liveCapture = {}
  io.stderr:write("TRACE ", name, " open\n")
  commands.C64PictureWorkshop.onclick()
  io.stderr:write("TRACE ", name, " opened\n")
  local monitor = assert(monitorWindow(), name .. ": no monitor window")
  check(name .. " opens live as CRT Monitor Native", monitor.title:find("^CRT Monitor Native v") ~= nil, monitor.title)
  check(name .. " live has Default zoom instead of 2x, 3x and 2x detail", monitor.widgets["Default zoom"]
      and not monitor.widgets["2x"] and not monitor.widgets["3x"] and not monitor.widgets["2x detail"]
      and true or false)
  check(name .. " live has no 2:1 pixels switch", not monitor.widgets.two_to_one_pixels
      and not monitor.widgets["2:1 pixels"])
  check(name .. " live has Center", monitor.widgets.center ~= nil and monitor.widgets.center.kind == "check")
  if expect.afterOpen then expect.afterOpen() end
  local windowCount = #windows
  local callsBefore = helperCalls
  local monitorCallsBefore = #monitor.monitorCalls
  monitor.widgets["Refresh"].onclick()
  check(name .. " live refresh runs no helper", helperCalls == callsBefore,
      string.format("%d helper calls", helperCalls - callsBefore))
  check(name .. " live refresh keeps its window", monitorWindow() == monitor and not monitor.closed,
      string.format("%d -> %d windows", windowCount, #windows))
  check(name .. " live refresh reconfigures the view", #monitor.monitorCalls == monitorCallsBefore + 1)
  local view = monitor.monitorCalls[#monitor.monitorCalls]
  local live = liveCapture
  if expect.doubled ~= nil then
    check(name .. " pixel widths follow the document", view.doubleWidth == expect.doubled and live.source
        and live.source.width == expect.sourceWidth and true or false, string.format("doubleWidth %s, source %d wide",
        tostring(view.doubleWidth), live.source and live.source.width or -1))
  end
  if expect.referenceShows ~= nil then
    -- drawSprite leaves reference layers out.
    local artwork = Image(sprite.width, sprite.height, ColorMode.RGB)
    artwork:drawSprite(sprite, 1)
    local layers = {}
    for _, layer in ipairs(sprite.layers) do
      layers[#layers + 1] = layer.name .. (layer.isReference and " (reference)" or "")
    end
    check(name .. (expect.referenceShows and " shows its reference" or " hides its reference"),
        (not pixelsEqual(live.source, artwork)) == expect.referenceShows, table.concat(layers, ", "))
  end
  if expect.detail ~= nil then
    local detail = live.detail
    if expect.detail then
      check(name .. " shows its references' own pixels", detail ~= nil and detail.width == expect.detail.width
          and detail.height == expect.detail.height, detail and string.format("%dx%d", detail.width, detail.height))
      if detail and expect.detail.check then
        local same, why = expect.detail.check(detail)
        check(name .. " draws them as the editor does", same, why)
      end
    else
      check(name .. " enlarges its composite", detail == nil)
    end
  end
  local liveInfo = infoLines()
  local liveClashes = clashLayerImage(sprite)
  -- The marks painter runs with a viewport, as the view calls it.
  local log = {}
  local paint = monitor.widgets.monitor.onpaint
  local painted = pcall(paint, { context = fakeContext(log), viewport = {
    x = -40, y = 10, width = view.width * 2, height = view.height * 2, sourceX = 0, sourceY = 0, scaleX = 2, scaleY = 2 } })
  check(name .. " marks paint in a zoomed viewport", painted)
  if expect.exclude then
    local excluded = false
    for _, id in ipairs(view.exclude) do if id == expect.exclude then excluded = true end end
    check(name .. " view leaves out the clash layer", excluded)
  end

  -- The helper's path for the same document.
  io.stderr:write("TRACE ", name, " classic\n")
  CRTMonitor = nil
  callsBefore = helperCalls
  monitor.widgets["Refresh"].onclick()
  local classic = assert(monitorWindow(), name .. ": no classic monitor")
  check(name .. " classic path has no live view", classic.title:find("^CRT Monitor v") ~= nil, classic.title)
  check(name .. " classic has no 2:1 pixels switch", not classic.widgets.two_to_one_pixels
      and not classic.widgets["2:1 pixels"])
  check(name .. " classic has no Center", classic.widgets.center == nil)
  local classicInfo = infoLines()
  check(name .. " Document Info names the zoomable 2x render", liveInfo:find("2x render, zoomable", 1, true) ~= nil,
      liveInfo)
  local liveAsClassic = liveInfo:gsub("2x render, zoomable", "2x detail, 2x render")
  check(name .. " Document Info matches", liveAsClassic == classicInfo, liveInfo .. "  //  " .. classicInfo)
  check(name .. " classic keeps 2x, 3x and 2x detail", classic.widgets["2x"] and classic.widgets["3x"]
      and classic.widgets["2x detail"] and not classic.widgets["Default zoom"] and not classic.widgets.crt_options
      and true or false)
  if live.raw then
    check(name .. " shows without CRT processing", expect.raw == true, live.reason)
    check(name .. " classic runs no helper either", helperCalls == callsBefore)
    local drawn = classicCanvasImage(classic)
    if expect.detailedReference then
      -- The helper's monitor draws a reduced reference smoothly from its own pixels at the preview's size; the live
      -- view shows the frame's composite.
      check(name .. " classic draws its unprocessed preview", drawn ~= nil)
    else
      local resized = Image(live.source)
      local width = live.source.width * profile.presentationScale
      if profile.trueAspect ~= false then
        width = math.ceil(string.unpack("f", string.pack("f", width * PAL_PIXEL_ASPECT)))
      end
      resized:resize { width = width, height = live.source.height * profile.presentationScale, method = "nearest" }
      local same, why = pixelsEqual(drawn, resized)
      check(name .. " unprocessed preview matches", same, why)
    end
  else
    check(name .. " renders with CRT processing", not expect.raw, live.reason)
    check(name .. " classic runs the helper", helperCalls == callsBefore + 1)
    io.stderr:write("TRACE load input\n")
    local input = loadPNG(assert(lastHelper["input.png"], "no helper input"))
    io.stderr:write("TRACE loaded input\n")
    local same, why = pixelsEqual(live.source, input)
    check(name .. " source equals the helper's input", same, why)
    local output = readPAM(assert(lastHelper["output.pam"], "no helper output"))
    local rendered = live.rendered
    check(name .. " render size", rendered.width == output.width and rendered.height == output.height,
        string.format("%dx%d vs %dx%d", rendered.width, rendered.height, output.width, output.height))
    if rendered.width == output.width and rendered.height == output.height then
      local stats = compareBytes(rowBytes(rendered, 4), output.bytes)
      local within = stats.max <= 1 or (stats.over1 <= 0.001 and stats.mean <= 0.03)
      check(name .. " render within tolerance", within, string.format("max %d, >1 %.4f%%, mean %.4f",
          stats.max, stats.over1 * 100, stats.mean))
    end
    if lastHelper["indexed.pam"] then
      local indexed = readPAM(lastHelper["indexed.pam"])
      local stats = compareBytes(rowBytes(assert(live.indexed, "no live indices"), 1), indexed.bytes)
      check(name .. " indices equal the helper's", stats.max == 0, string.format("max %d", stats.max))
      local classicClashes = clashLayerImage(sprite)
      local equal = liveClashes and classicClashes and (type(liveClashes) == "string" and liveClashes == classicClashes
          or (type(liveClashes) ~= "string" and type(classicClashes) ~= "string" and liveClashes:isEqual(classicClashes)))
      check(name .. " clash marks equal", equal and true or false)
    else
      check(name .. " clash check expectation", not expect.clashes, "no indexed output")
    end
  end
  classic:close()
end

-- Documents.
-- The picture as an RGB document, whatever the PNG stores, which the cases below start from.
local function picture()
  local sprite = Sprite { fromFile = picturePath }
  if sprite.colorMode ~= ColorMode.RGB then
    app.sprite = sprite
    app.command.ChangePixelFormat { format = "rgb" }
  end
  return sprite
end
local function addLayer(sprite, name, draw, opacity)
  local layer = sprite:newLayer()
  layer.name = name
  if opacity then layer.opacity = opacity end
  local image = Image(sprite.width, sprite.height, sprite.colorMode)
  draw(image)
  sprite:newCel(layer, 1, image, Point(0, 0))
  return layer
end

-- 1. VICE, own palette, Multicolor, clash checks, 2x true aspect.
do
  local sprite = picture()
  local profile = { emulation = "VICE", presentationScale = 2, trueAspect = true, twoToOnePixels = false,
    autoRefresh = true, clashCheck = true, cellOutline = true, bitmapMode = "Multicolor", managedPalette = false,
    viceBrightness = 100, viceContrast = 125, viceSaturation = 125, viciiModel = "8565" }
  -- The first open adds the clash layer; the case then leaves it out.
  runCase("vice-own-multicolor-clashes", sprite, profile)
  local clashLayer
  for _, layer in ipairs(sprite.layers) do if layer.name:lower() == "color clashes" then clashLayer = layer end end
  check("clash layer exists", clashLayer ~= nil)
  io.stderr:write("TRACE clash layer id ", tostring(clashLayer and clashLayer.id), "\n")
  runCase("vice-own-multicolor-clashes-again", sprite, profile, { exclude = clashLayer and clashLayer.id })
  -- 2. Hires, 3x, square pixels, other calibration and model.
  runCase("vice-own-hires-square", sprite, { emulation = "VICE", presentationScale = 2, trueAspect = false,
    twoToOnePixels = false, autoRefresh = true, clashCheck = true, cellOutline = false, bitmapMode = "Hires",
    managedPalette = false, viceBrightness = 80, viceContrast = 140, viceSaturation = 60, viciiModel = "6569R1" })
  -- 3. More than 16 colors.
  addLayer(sprite, "gradient", function(image)
    for x = 0, 31 do image:drawPixel(x, 0, app.pixelColor.rgba(x * 8, 255 - x * 8, 128, 255)) end
  end)
  runCase("vice-own-too-many-colors", sprite, { emulation = "VICE", presentationScale = 2, trueAspect = true,
    twoToOnePixels = false, autoRefresh = true, clashCheck = false, cellOutline = false, bitmapMode = "Multicolor",
    managedPalette = false, viceBrightness = 100, viceContrast = 125, viceSaturation = 125, viciiModel = "8565" },
    { raw = true })
  -- 4. MAME over the same 17+ colors, with a half-transparent layer and its own settings.
  addLayer(sprite, "veil", function(image)
    image:clear(app.pixelColor.rgba(255, 0, 0, 255))
  end, 96)
  runCase("vice-own-partial-alpha", sprite, { emulation = "VICE", presentationScale = 2, trueAspect = true,
    twoToOnePixels = false, autoRefresh = true, clashCheck = false, cellOutline = false, bitmapMode = "Multicolor",
    managedPalette = false, viceBrightness = 100, viceContrast = 125, viceSaturation = 125, viciiModel = "8565" },
    { raw = true })
  runCase("mame-alpha-snes-curved", sprite, { emulation = "MAME", presentationScale = 2, trueAspect = true,
    twoToOnePixels = false, autoRefresh = true, clashCheck = false, cellOutline = false, bitmapMode = "Multicolor",
    mamePixelAspect = "snes", mameCurvature = true, mameBrightness = 1.1, mameContrast = 0.9, mameSaturation = 1.234 })
  runCase("mame-defaults", sprite, { emulation = "MAME", presentationScale = 2, trueAspect = true,
    twoToOnePixels = false, autoRefresh = true, clashCheck = false, cellOutline = false, bitmapMode = "Multicolor" })
  sprite:close()
end

-- 5. A managed (VICE palette) indexed document, then one with an index beyond the C64's 16.
do
  local sprite = picture()
  local colors, seen = {}, {}
  for pixel in sprite.cels[1].image:pixels() do
    local v = pixel()
    if not seen[v] then seen[v] = true; colors[#colors + 1] = v end
  end
  assert(#colors <= 16, "The picture has more than 16 colors")
  local palette = Palette(17)
  for index = 0, 16 do
    local v = colors[index + 1] or colors[1]
    palette:setColor(index, Color { r = app.pixelColor.rgbaR(v), g = app.pixelColor.rgbaG(v), b = app.pixelColor.rgbaB(v), a = 255 })
  end
  palette:setColor(16, Color { r = 0, g = 0, b = 0, a = 0 })
  sprite:setPalette(palette)
  app.sprite = sprite
  app.command.ChangePixelFormat { format = "indexed" }
  sprite.transparentColor = 16
  local profile = { emulation = "VICE", presentationScale = 2, trueAspect = true, twoToOnePixels = false,
    autoRefresh = true, clashCheck = true, cellOutline = false, bitmapMode = "Multicolor", managedPalette = true,
    viceBrightness = 100, viceContrast = 125, viceSaturation = 125, viciiModel = "8565" }
  runCase("vice-managed-indexed", sprite, profile)
  runCase("vice-managed-indexed-again", sprite, profile)
  -- Opening the monitor gives the document VICE's display palette; after that, widen it by one entry that
  -- repeats color 0, so the RGB composite still has 16 colors, and use it.
  runCase("vice-managed-index-beyond-16", sprite, profile, { raw = true, afterOpen = function()
    app.sprite = sprite
    local current = sprite.palettes[1]
    local wider = Palette(18)
    for index = 0, 16 do wider:setColor(index, current:getColor(index)) end
    wider:setColor(17, current:getColor(0))
    sprite:setPalette(wider)
    addLayer(sprite, "beyond", function(image)
      image:clear(16)
      image:drawPixel(5, 5, 17)
    end)
  end })
  sprite:close()
end

-- 6. The document decides 2:1 pixels: a 160-wide Multicolor picture doubles its widths in square pixels or
-- Aseprite's 2:1 pixel ratio, whatever an old profile says, and a 320-wide one in square pixels does not.
do
  local source = picture()
  local sprite = Sprite(160, 200, ColorMode.RGB)
  local image = Image(160, 200, ColorMode.RGB)
  for y = 0, 199 do
    for x = 0, 159 do image:drawPixel(x, y, source.cels[1].image:getPixel(x * 2, y)) end
  end
  sprite:newCel(sprite.layers[1], 1, image, Point(0, 0))
  source:close()
  runCase("vice-own-two-to-one", sprite, { emulation = "VICE", presentationScale = 2, trueAspect = true,
    twoToOnePixels = true, autoRefresh = true, clashCheck = true, cellOutline = true, bitmapMode = "Multicolor",
    managedPalette = false, viceBrightness = 100, viceContrast = 125, viceSaturation = 125, viciiModel = "8565" },
    { doubled = true, sourceWidth = 320 })
  app.sprite = sprite
  app.transaction("Double-wide pixels", function() sprite.pixelRatio = Size(2, 1) end)
  runCase("vice-pixel-ratio-two-to-one", sprite, { emulation = "VICE", presentationScale = 2, trueAspect = true,
    twoToOnePixels = false, autoRefresh = true, clashCheck = true, cellOutline = false, bitmapMode = "Multicolor",
    managedPalette = false, viceBrightness = 100, viceContrast = 125, viceSaturation = 125, viciiModel = "8565" },
    { doubled = true, sourceWidth = 320 })
  sprite:close()
  local square = picture()
  runCase("vice-old-two-to-one-profile-on-square-pixels", square, { emulation = "VICE", presentationScale = 2,
    trueAspect = true, twoToOnePixels = true, autoRefresh = true, clashCheck = false, cellOutline = false,
    bitmapMode = "Multicolor", managedPalette = false, viceBrightness = 100, viceContrast = 125,
    viceSaturation = 125, viciiModel = "8565" }, { doubled = false, sourceWidth = 320 })
  square:close()
end

-- 6b. First-Time Document Setup asks only for the bitmap mode.
do
  local sprite = picture()
  app.sprite = sprite
  CRTMonitor = recording
  commands.C64PictureWorkshop.onclick()
  local emulationDialog
  for index = #windows, 1, -1 do
    if not windows[index].closed and windows[index].widgets["VICE (Commodore 64)"] then
      emulationDialog = windows[index]
      break
    end
  end
  check("setup: emulation dialog opens", emulationDialog ~= nil)
  if emulationDialog then
    emulationDialog.widgets["VICE (Commodore 64)"].onclick()
    local setup
    for index = #windows, 1, -1 do
      local w = windows[index]
      if not w.closed and w.title and w.title:find("^First%-Time Document Setup") then setup = w break end
    end
    check("setup: First-Time Document Setup opens", setup ~= nil)
    if setup then
      check("setup: bitmap mode remains", setup.widgets.bitmap_mode ~= nil)
      check("setup: no 2:1 pixels switch", not setup.widgets.two_to_one_pixels and not setup.widgets["2:1 pixels"])
      setup.widgets["Cancel"].onclick()
    end
  end
  sprite:close()
end

-- 7. A transparent canvas with one half-transparent pixel.
do
  local sprite = Sprite(320, 200, ColorMode.RGB)
  local image = Image(320, 200, ColorMode.RGB)
  for x = 0, 99 do image:drawPixel(x, 10, app.pixelColor.rgba(255, 255, 255, 255)) end
  image:drawPixel(7, 3, app.pixelColor.rgba(255, 255, 255, 128))
  sprite:newCel(sprite.layers[1], 1, image, Point(0, 0))
  runCase("vice-own-partial-transparency", sprite, { emulation = "VICE", presentationScale = 2, trueAspect = true,
    twoToOnePixels = false, autoRefresh = true, clashCheck = false, cellOutline = false, bitmapMode = "Multicolor",
    managedPalette = false, viceBrightness = 100, viceContrast = 125, viceSaturation = 125, viciiModel = "8565" },
    { raw = true })
  -- Transparent pixels turn black for VICE.
  image:drawPixel(7, 3, app.pixelColor.rgba(255, 255, 255, 0))
  sprite.cels[1].image = image
  runCase("vice-own-transparent-background", sprite, { emulation = "VICE", presentationScale = 2, trueAspect = true,
    twoToOnePixels = false, autoRefresh = true, clashCheck = true, cellOutline = false, bitmapMode = "Multicolor",
    managedPalette = false, viceBrightness = 100, viceContrast = 125, viceSaturation = 125, viciiModel = "8565" })
  sprite:close()
end

-- 8. CRT options reach the live view as they change, without the helper, and the in-process palette is the
-- helper's.
local function optionsWindow()
  for index = #windows, 1, -1 do
    local w = windows[index]
    if not w.closed and w.widgets.brightness then return w end
  end
end
do
  local sprite = picture()
  for _, emulationName in ipairs { "VICE", "MAME" } do
    setProfile(sprite, { emulation = emulationName, presentationScale = 2, trueAspect = true, twoToOnePixels = false,
      autoRefresh = true, clashCheck = false, cellOutline = false, bitmapMode = "Multicolor", managedPalette = false,
      viceBrightness = 100, viceContrast = 125, viceSaturation = 125, viciiModel = "8565" })
    CRTMonitor = recording
    commands.C64PictureWorkshop.onclick()
    local monitor = assert(monitorWindow())
    local windowCount = #windows
    if not monitor.widgets.crt_options.visible then monitor.widgets["CRT options"].onclick() end
    check(emulationName .. " CRT options dock beside the live view", monitor.widgets.crt_options.visible == true
        and #windows == windowCount and optionsWindow() == monitor)
    check(emulationName .. " docked CRT options leave Forget saved settings to Document Info",
        monitor.widgets["Forget saved settings"] == nil and monitor.widgets["Reset calibration"] ~= nil)
    if emulationName == "VICE" then
      check("docked VIC-II models are short", monitor.widgets.vicii_6569r1.text == "6569R1"
          and monitor.widgets.vicii_8565.text == "8565")
      local palette
      for _, widget in ipairs(monitor.order) do
        if widget.kind == "canvas" and widget.width == 96 then palette = widget end
      end
      local rects = {}
      local context = { width = 160, height = 18, fillRect = function(_, r) rects[#rects + 1] = r end }
      if palette then palette.onpaint({ context = context }) end
      local wide = #rects == 16
      for _, r in ipairs(rects) do
        if r.width <= r.height then wide = false end
      end
      check("docked palette swatches are rectangles in two rows of eight", palette ~= nil and wide
          and rects[1].y == 0 and rects[9].y == 9 and rects[9].x == 0 and rects[16].x + rects[16].width == 160
          and rects[16].y + rects[16].height == 18, #rects .. " swatches")
    end
    local options = monitor
    local calls, helper = #monitor.monitorCalls, helperCalls
    options.values.brightness = emulationName == "VICE" and 140 or 120
    options.widgets.brightness.onchange()
    local last = monitor.monitorCalls[#monitor.monitorCalls]
    local moved = emulationName == "VICE" and last.vice and last.vice.brightness == 1400
        or emulationName == "MAME" and last.mame and last.mame.brightness == 1.2
    check(emulationName .. " brightness slider reaches the live view at once",
        #monitor.monitorCalls == calls + 1 and moved and last.refresh == false and monitorWindow() == monitor)
    if emulationName == "VICE" then
      options.widgets.vicii_6569r1.onclick()
      last = monitor.monitorCalls[#monitor.monitorCalls]
      check("VIC-II model reaches the live view at once", last.vice.model == "6569R1" and last.refresh == false)
    else
      options.values.curvature = true
      options.widgets.curvature.onclick()
      last = monitor.monitorCalls[#monitor.monitorCalls]
      check("curvature reaches the live view at once", last.mame.curvature == true and last.refresh == false)
    end
    monitor.widgets["Reset calibration"].onclick()
    last = monitor.monitorCalls[#monitor.monitorCalls]
    local reset = emulationName == "VICE" and last.vice.brightness == 1000 and monitor.values.brightness == 100
        or emulationName == "MAME" and last.mame.brightness == 1 and monitor.values.brightness == 100
    check(emulationName .. " Reset calibration reaches the view and the sliders", reset,
        tostring(monitor.values.brightness))
    monitor.widgets["Default zoom"].onclick()
    last = monitor.monitorCalls[#monitor.monitorCalls]
    check(emulationName .. " Default zoom resets the view's zoom", last.resetZoom == true and last.refresh == false)
    check(emulationName .. " CRT options run no helper", helperCalls == helper,
        string.format("%d helper calls", helperCalls - helper))
    if emulationName == "MAME" then
      monitor.widgets["CRT options"].onclick()
      check("CRT options hide again", monitor.widgets.crt_options.visible == false)
    end
    monitor:close()
  end
  sprite:close()

  -- A 3x profile renders live at 2x, exports at 2x, and keeps its 3x for the helper's monitor.
  local sprite3 = picture()
  setProfile(sprite3, { emulation = "VICE", presentationScale = 3, trueAspect = true, twoToOnePixels = false,
    autoRefresh = true, clashCheck = false, cellOutline = false, bitmapMode = "Multicolor", managedPalette = false,
    viceBrightness = 100, viceContrast = 125, viceSaturation = 125, viciiModel = "8565" })
  CRTMonitor = recording
  liveCapture = {}
  commands.C64PictureWorkshop.onclick()
  local monitor3 = assert(monitorWindow())
  check("a 3x profile renders live at 2x", liveCapture.options and liveCapture.options.scale == 2
      and liveCapture.rendered and liveCapture.rendered.height == 400,
      tostring(liveCapture.rendered and liveCapture.rendered.height))
  local exportCalls = helperCalls
  local realShowExport
  pcall(function() monitor3.widgets.Export.onclick() end)
  local renders = {}
  for index = exportCalls + 1, helperCalls do
    local scale = helperScripts[index]:match("'%-%-render' '(%d)x'")
    if scale then renders[#renders + 1] = scale end
  end
  check("live Export asks the helper for 2x", #renders == 1 and renders[1] == "2", table.concat(renders, ","))
  for index = #windows, 1, -1 do if not windows[index].closed and windows[index] ~= monitor3 then windows[index]:close() end end
  monitor3:close()
  local saved = sprite3.properties("jozsefschaffer/c64-picture-workshop")
  check("the profile keeps its 3x", saved.presentationScale == 3, tostring(saved.presentationScale))
  sprite3:close()

  -- The palette: CRTMonitor.palette against the helper's --palette for the same configuration.
  local helperPath = app.fs.joinPath(pluginDir, "bin", "macos", "crtdisplaykit")
  for _, vice in ipairs {
    { brightness = 1000, contrast = 1250, saturation = 1250, model = "8565" },
    { brightness = 1400, contrast = 800, saturation = 300, model = "6569R1" },
    { brightness = 0, contrast = 2000, saturation = 2000, model = "8565" } } do
    local config = app.fs.joinPath(captureDir, "palette.json")
    local out = app.fs.joinPath(captureDir, "palette.pam")
    local f = assert(io.open(config, "wb"))
    f:write(string.format('{"version": 1, "tint": 1000, "gamma": 1000, "blur": 500, "scanline_shade": 750, '
        .. '"odd_line_offset": 750, "odd_line_phase": 1250, "delay_line": "full", "vicii_model": "%s", '
        .. '"brightness": %d, "contrast": %d, "saturation": %d}\n', vice.model:lower(), vice.brightness,
        vice.contrast, vice.saturation))
    f:close()
    realExecute(string.format("'%s' --palette '%s' --config '%s' > /dev/null", helperPath, out, config))
    local helperPalette = readPAM(out)
    local native = native.palette { emulation = "VICE", vice = vice }
    local stats = compareBytes(rowBytes(native, 4), helperPalette.bytes)
    check(string.format("palette %d/%d/%d %s equals the helper's", vice.brightness, vice.contrast,
        vice.saturation, vice.model), native.width == helperPalette.width and stats.max == 0,
        string.format("max %d", stats.max))
  end
end

-- 9. Center, as the Preview window's: on for each document, off after a drag, back on from the check, and
-- remembered per document while Aseprite runs.
do
  local profile = { emulation = "VICE", presentationScale = 2, trueAspect = true, autoRefresh = true,
    clashCheck = false, cellOutline = false, bitmapMode = "Multicolor", managedPalette = false,
    viceBrightness = 100, viceContrast = 125, viceSaturation = 125, viciiModel = "8565" }
  local first, second = picture(), picture()
  setProfile(first, profile)
  CRTMonitor = recording
  app.sprite = first
  commands.C64PictureWorkshop.onclick()
  local monitor = assert(monitorWindow())
  local created = monitor.monitorCalls[1]
  check("Center starts on", monitor.widgets.center ~= nil and monitor.values.center == true
      and created.center == true and type(created.oncenter) == "function")
  local calls = #monitor.monitorCalls
  created.oncenter({ center = false })
  check("a drag that turns Center off clears the check", monitor.values.center == false
      and #monitor.monitorCalls == calls)
  monitor.values.center = true
  monitor.widgets.center.onclick()
  local last = monitor.monitorCalls[#monitor.monitorCalls]
  check("the check turns Center back on in the view", #monitor.monitorCalls == calls + 1 and last.center == true
      and last.refresh == false and last.vice ~= nil and last.width ~= nil and last.resetZoom == nil)
  created.oncenter({ center = false })
  monitor:close()
  app.sprite = first
  commands.C64PictureWorkshop.onclick()
  monitor = assert(monitorWindow())
  check("the document keeps Center off when the monitor opens again", monitor.values.center == false
      and monitor.monitorCalls[1].center == false)
  monitor:close()
  setProfile(second, profile)
  app.sprite = second
  commands.C64PictureWorkshop.onclick()
  monitor = assert(monitorWindow())
  check("another document starts with Center on", monitor.values.center == true
      and monitor.monitorCalls[1].center == true)
  monitor:close()
  first:close()
  second:close()
end

-- 10. Visible reference layers, which the live view draws as the helper's path does: each reference cel as an
-- ordinary cel at its place on the canvas, resized there nearest-neighbor from its own pixels.
-- A reference layer on top whose cel holds a width x height image of color(x, y) placed at place.width x
-- place.height, as Aseprite places a reference it fits to the canvas: only the cel's bounds scale, and they may be
-- fractional.
local function addReference(sprite, width, height, color, place)
  app.sprite = sprite
  app.command.NewLayer { reference = true }
  local reference = app.layer
  local image = Image(width, height, sprite.colorMode)
  for y = 0, height - 1 do
    for x = 0, width - 1 do image:drawPixel(x, y, color(x, y)) end
  end
  sprite:newCel(reference, 1, image, Point(place.x, place.y))
  reference:cel(1).image:resize { width = place.width, height = place.height, pivot = place.pivot }
  if place.then_width then
    -- A second resize scales the bounds the first left, so the size turns fractional too.
    reference:cel(1).image:resize { width = place.then_width, height = place.then_height }
  end
  reference.stackIndex = #sprite.layers
  return reference
end
-- The picture's own layer as an ordinary one, so a reference can go beneath it.
local function withoutBackground(sprite)
  if sprite.backgroundLayer then
    app.sprite = sprite
    app.layer = sprite.backgroundLayer
    app.command.LayerFromBackground()
  end
end
local function pictureColors(sprite, count)
  local colors, seen = {}, {}
  for pixel in sprite.cels[1].image:pixels() do
    local v = pixel()
    if not seen[v] then seen[v] = true; colors[#colors + 1] = v end
    if #colors == count then break end
  end
  return colors
end
-- Neighbors differ, so any other sampling of the reduction shows.
local function pattern(x, y) return (x * 7 + y * 3 + (x * y) % 5) % 4 end
local function gradient(x, y) return app.pixelColor.rgba(x % 256, y % 256, (x * 3 + y) % 256, 255) end
local fitted = { x = 3, y = 0, width = 318, height = 200, pivot = Point(2, 2) }
-- Bounds about -20.5, -15.6, 643.2 x 406.8, where Aseprite's own reference drawing samples other pixels than the
-- helper's path does.
local overhanging = { x = -20, y = -15, width = 700, height = 440, pivot = Point(7, 9), then_width = 600,
  then_height = 380 }
local viceProfile = { emulation = "VICE", presentationScale = 2, trueAspect = true, twoToOnePixels = false,
  autoRefresh = true, clashCheck = false, cellOutline = false, bitmapMode = "Multicolor", managedPalette = false,
  viceBrightness = 100, viceContrast = 125, viceSaturation = 125, viciiModel = "8565" }
do
  local sprite = picture()
  withoutBackground(sprite)
  local reference = addReference(sprite, 653, 411, gradient, fitted)
  reference.stackIndex = 1
  runCase("reference-covered", sprite, viceProfile, { referenceShows = false })
  reference.stackIndex = #sprite.layers
  runCase("reference-detailed-unprocessed", sprite, viceProfile, { raw = true, detailedReference = true,
    referenceShows = true, detail = { width = 960, height = 600 } })
  runCase("reference-mame", sprite, { emulation = "MAME", presentationScale = 2, trueAspect = true,
    twoToOnePixels = false, autoRefresh = true, clashCheck = false, cellOutline = false, bitmapMode = "Multicolor" },
    { referenceShows = true })
  reference.isVisible = false
  runCase("reference-hidden", sprite, viceProfile, { referenceShows = false })
  sprite:deleteLayer(reference)
  local colors = pictureColors(sprite, 4)
  reference = addReference(sprite, 653, 411, function(x, y) return colors[pattern(x, y) % #colors + 1] end, fitted)
  runCase("reference-c64-colors-reduced", sprite, viceProfile, { referenceShows = true })
  sprite:deleteLayer(reference)
  reference = addReference(sprite, 653, 411, function(x, y) return colors[pattern(x, y) % #colors + 1] end,
    overhanging)
  local bounds = reference:cel(1).bounds
  check("the overhanging reference's bounds", bounds.x == -20 and bounds.y == -15 and bounds.width == 643
      and bounds.height == 406, string.format("%d,%d %dx%d", bounds.x, bounds.y, bounds.width, bounds.height))
  runCase("reference-c64-colors-overhanging", sprite, viceProfile, { referenceShows = true })
  sprite:deleteLayer(reference)
  local group = sprite:newGroup()
  reference = addReference(sprite, 100, 80, gradient, { x = 10, y = 20, width = 250, height = 179 })
  reference.parent = group
  reference.opacity = 160
  reference.blendMode = BlendMode.MULTIPLY
  runCase("reference-enlarged-in-group", sprite, viceProfile, { raw = true, referenceShows = true, detail = false })
  sprite:close()
end
-- Without CRT processing, the live view shows a reference with more pixels than its place as Aseprite's editor draws
-- it, at a zoom that keeps its pixels: here exactly four times the canvas, so the view holds the reference's own
-- pixels, and the artwork in its transparent half as four-by-four blocks.
local function detailCheck(reference, artwork, ratio)
  return function(detail)
    for y = 0, detail.height - 1 do
      for x = 0, detail.width - 1 do
        local expected = reference:getPixel(x, y)
        if app.pixelColor.rgbaA(expected) == 0 then expected = artwork:getPixel(x // (4 * ratio), y // 4) end
        if detail:getPixel(x, y) ~= expected then
          return false, string.format("pixel %d,%d: %08x vs %08x", x, y, detail:getPixel(x, y), expected)
        end
      end
    end
    return true
  end
end
local function halfGradient(x, y)
  return x < 640 and app.pixelColor.rgba(0, 0, 0, 0) or gradient(x, y)
end
do
  local sprite = picture()
  local artwork = Image(sprite.width, sprite.height, ColorMode.RGB)
  artwork:drawSprite(sprite, 1)
  local reference = addReference(sprite, 1280, 800, halfGradient, { x = 0, y = 0, width = 320, height = 200 })
  runCase("reference-detail-four-times", sprite, viceProfile, { raw = true, detailedReference = true,
    referenceShows = true, detail = { width = 1280, height = 800,
      check = detailCheck(reference:cel(1).image, artwork, 1) } })
  sprite:deleteLayer(reference)
  -- A reference with far more pixels stops at four megapixels.
  reference = addReference(sprite, 3200, 2000, function(x, y) return gradient(x // 10, y // 10) end,
    { x = 0, y = 0, width = 320, height = 200 })
  runCase("reference-detail-capped", sprite, viceProfile, { raw = true, detailedReference = true,
    referenceShows = true, detail = { width = 2560, height = 1600 } })
  sprite:close()

  -- 2:1 pixels count twice in width.
  local source = picture()
  sprite = Sprite(160, 200, ColorMode.RGB)
  local image = Image(160, 200, ColorMode.RGB)
  for y = 0, 199 do
    for x = 0, 159 do image:drawPixel(x, y, source.cels[1].image:getPixel(x * 2, y)) end
  end
  sprite:newCel(sprite.layers[1], 1, image, Point(0, 0))
  source:close()
  app.sprite = sprite
  app.transaction("Double-wide pixels", function() sprite.pixelRatio = Size(2, 1) end)
  reference = addReference(sprite, 1280, 800, halfGradient, { x = 0, y = 0, width = 160, height = 200 })
  runCase("reference-detail-two-to-one", sprite, viceProfile, { raw = true, detailedReference = true,
    referenceShows = true, doubled = true, sourceWidth = 320, detail = { width = 1280, height = 800,
      check = detailCheck(reference:cel(1).image, image, 2) } })
  sprite:close()
end

-- A managed indexed document keeps its indices while its references change nothing, then takes the RGB composite.
do
  local sprite = picture()
  local colors = pictureColors(sprite, 16)
  local palette = Palette(17)
  for index = 0, 16 do
    local v = colors[index + 1] or colors[1]
    palette:setColor(index, Color { r = app.pixelColor.rgbaR(v), g = app.pixelColor.rgbaG(v), b = app.pixelColor.rgbaB(v), a = 255 })
  end
  palette:setColor(16, Color { r = 0, g = 0, b = 0, a = 0 })
  sprite:setPalette(palette)
  app.sprite = sprite
  app.command.ChangePixelFormat { format = "indexed" }
  sprite.transparentColor = 16
  withoutBackground(sprite)
  local reference = addReference(sprite, 653, 411, pattern, fitted)
  reference.stackIndex = 1
  local profile = { emulation = "VICE", presentationScale = 2, trueAspect = true, twoToOnePixels = false,
    autoRefresh = true, clashCheck = true, cellOutline = false, bitmapMode = "Multicolor", managedPalette = true,
    viceBrightness = 100, viceContrast = 125, viceSaturation = 125, viciiModel = "8565" }
  runCase("reference-managed-covered", sprite, profile)
  reference.stackIndex = #sprite.layers
  runCase("reference-managed-showing", sprite, profile)
  sprite:close()
end

for _, line in ipairs(results) do print(line) end
print(string.format("%d checks, %d failed, %d helper calls in all", #results, failures, helperCalls))
