// CRTDisplayKit 0.4.0 (a1354a0)
// Renderer reproducing VICE 3.10's VIC-II PAL CRT emulation, https://vice-emu.sourceforge.io/
// WebGL 2 adaptation of MAME 0.289's CRT-Geom Deluxe shaders, GPL-2.0-or-later, https://github.com/mamedev/mame
// Copyright (C) 2010-2012 cgwg, Themaister and DOLLS (vertex shader)
// Copyright (C) 2010-2016 cgwg, Themaister and DOLLS (fragment shader)

// src/internal/import/shared.js
var importValueKinds = /* @__PURE__ */ new WeakMap();
var C64ImportError = class extends Error {
  constructor(domain, code, details = {}) {
    super(`${domain}: ${code}`);
    this.name = "C64ImportError";
    this.domain = domain;
    this.code = code;
    this.details = Object.freeze({ ...details });
  }
};
function fail(domain, code, details) {
  throw new C64ImportError(domain, code, details);
}
function colorKey({ r, g, b }) {
  return r << 16 | g << 8 | b;
}
function ownColor(value) {
  if (!value || ![value.r, value.g, value.b].every((v) => Number.isInteger(v) && v >= 0 && v <= 255)) {
    fail("mapping", "invalidRGBColor");
  }
  return Object.freeze({ r: value.r, g: value.g, b: value.b });
}
var CANONICAL_PALETTE = Object.freeze(
  [
    0,
    16777215,
    11484248,
    8319958,
    11157749,
    6477106,
    2899436,
    16777030,
    12018462,
    7820032,
    15629205,
    6447714,
    9737364,
    12058502,
    7570943,
    13487565
  ].map((value) => Object.freeze({ r: value >> 16, g: value >> 8 & 255, b: value & 255 }))
);
var CANONICAL_COLOR_NAMES = Object.freeze([
  "black",
  "white",
  "red",
  "cyan",
  "purple",
  "green",
  "blue",
  "yellow",
  "orange",
  "brown",
  "light red",
  "dark gray",
  "gray",
  "light green",
  "light blue",
  "light gray"
]);
var DEFAULT_IMPORT_LIMITS = Object.freeze({
  maximumPixelCount: 16777216,
  maximumDimension: 16384
});
function validateDimensions(width, height) {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width <= 0 || height <= 0) {
    fail("preparation", "invalidDimensions", { width, height });
  }
  const count = width * height * 4;
  if (!Number.isSafeInteger(count)) {
    fail("preparation", "dimensionOverflow", { width, height });
  }
  return count;
}
function validateLimits(width, height, supplied = DEFAULT_IMPORT_LIMITS) {
  if (supplied === null || typeof supplied !== "object" || Array.isArray(supplied)) {
    fail("preparation", "invalidLimits");
  }
  const limits = {
    maximumPixelCount: supplied.maximumPixelCount ?? DEFAULT_IMPORT_LIMITS.maximumPixelCount,
    maximumDimension: supplied.maximumDimension ?? DEFAULT_IMPORT_LIMITS.maximumDimension
  };
  if (!Number.isSafeInteger(limits.maximumPixelCount) || !Number.isSafeInteger(limits.maximumDimension) || limits.maximumPixelCount <= 0 || limits.maximumDimension <= 0) {
    fail("preparation", "invalidLimits");
  }
  const count = validateDimensions(width, height);
  if (width > limits.maximumDimension || height > limits.maximumDimension || count / 4 > limits.maximumPixelCount) {
    fail("preparation", "imageTooLarge", { width, height, ...limits });
  }
  return count;
}
function byteArray(value, domain = "preparation") {
  if (!(value instanceof Uint8Array) && !(value instanceof Uint8ClampedArray)) {
    fail(domain, "invalidByteBuffer");
  }
  return value;
}
function validateMappings(sourceColors, mappings) {
  if (!Array.isArray(mappings)) {
    fail("mapping", "invalidMappings");
  }
  const expected = new Set(sourceColors.map(colorKey)), targets = /* @__PURE__ */ new Set(), byColor = /* @__PURE__ */ new Map();
  for (const item of mappings) {
    const color = ownColor(item.sourceColor), key = colorKey(color), target = item.targetIndex;
    if (!expected.has(key)) {
      fail("mapping", "missingSourceColor", { sourceColor: color });
    }
    if (!Number.isInteger(target) || target < 0 || target > 15) {
      fail("mapping", "invalidTargetIndex", { targetIndex: target });
    }
    if (byColor.has(key)) {
      fail("mapping", "duplicateSourceColor", { sourceColor: color });
    }
    if (targets.has(target)) {
      fail("mapping", "duplicateTargetIndex", { targetIndex: target });
    }
    byColor.set(key, target);
    targets.add(target);
  }
  for (const sourceColor of sourceColors) {
    if (!byColor.has(colorKey(sourceColor))) {
      fail("mapping", "missingSourceColor", { sourceColor });
    }
  }
  return byColor;
}

// src/internal/contract.js
var MAX_CANVAS_PIXELS = 16777216;
var MAX_CANVAS_DIMENSION = 16384;
var OUTPUTS = Object.freeze(["2x", "3x"]);
var DEFAULT_OUTPUT = "2x";
function validateOutput(output) {
  if (!OUTPUTS.includes(output)) {
    throw new RangeError(`unsupported output: ${output}`);
  }
  return output;
}
function validateDimensions2(width, height) {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width <= 0 || height <= 0) {
    throw new RangeError("image dimensions must be positive safe integers");
  }
  if (width > MAX_CANVAS_DIMENSION || height > MAX_CANVAS_DIMENSION || width * height > MAX_CANVAS_PIXELS) {
    throw new RangeError("Canvas dimensions exceed 16,384 per side or 16,777,216 pixels");
  }
}
function createIndexedImage({ width, height, indices }) {
  validateDimensions2(width, height);
  if (!(indices instanceof Uint8Array)) {
    throw new TypeError("indices must be a Uint8Array");
  }
  if (indices.length !== width * height) {
    throw new RangeError(`expected ${width * height} color indices, got ${indices.length}`);
  }
  const snapshot = new Uint8Array(indices);
  for (let offset = 0; offset < snapshot.length; offset++) {
    if (snapshot[offset] > 15) {
      throw new RangeError(`invalid C64 color index ${snapshot[offset]} at offset ${offset}`);
    }
  }
  return Object.freeze({ width, height, indices: snapshot });
}

// src/internal/pixels.js
function renderPixels(input, { palette, width, height, transparentPixels }) {
  const image = createIndexedImage(input);
  if (transparentPixels !== void 0 && transparentPixels.length !== image.indices.length) {
    throw new RangeError("pixel transparency mask must match the input raster");
  }
  const rowBytes = width * 4;
  const rgba = new Uint8ClampedArray(rowBytes * height);
  for (let y = 0; y < height; y++) {
    const sourceY = Math.floor((y + 0.5) * image.height / height), row = y * rowBytes;
    for (let x = 0; x < width; x++) {
      const source = sourceY * image.width + Math.floor((x + 0.5) * image.width / width), target = row + x * 4;
      if (transparentPixels?.[source]) {
        continue;
      }
      const color = palette[image.indices[source]];
      rgba[target] = color[0];
      rgba[target + 1] = color[1];
      rgba[target + 2] = color[2];
      rgba[target + 3] = 255;
    }
  }
  return { width, height, rgba };
}
function renderRGBPixels({ width: sourceWidth, height: sourceHeight, rgba: source }, { width, height, adjust = null }) {
  const rowBytes = width * 4;
  const rgba = new Uint8ClampedArray(rowBytes * height);
  for (let y = 0; y < height; y++) {
    const sourceY = Math.floor((y + 0.5) * sourceHeight / height), row = y * rowBytes;
    for (let x = 0; x < width; x++) {
      const from = (sourceY * sourceWidth + Math.floor((x + 0.5) * sourceWidth / width)) * 4, target = row + x * 4;
      if (adjust) {
        adjust(source[from], source[from + 1], source[from + 2], rgba, target);
      } else {
        rgba[target] = source[from];
        rgba[target + 1] = source[from + 1];
        rgba[target + 2] = source[from + 2];
      }
      rgba[target + 3] = source[from + 3];
    }
  }
  return { width, height, rgba };
}

// src/internal/vice/settings.js
var RANGES = Object.freeze({
  brightness: { min: 0, max: 200, scale: 10, offset: 0 },
  contrast: { min: 0, max: 200, scale: 10, offset: 0 },
  saturation: { min: 0, max: 200, scale: 10, offset: 0 },
  tint: { min: -25, max: 25, scale: 40, offset: 1e3 },
  gamma: { min: 0, max: 4, scale: 1e3, offset: 0 },
  blur: { min: 0, max: 100, scale: 10, offset: 0 },
  scanlineShade: { min: 0, max: 100, scale: 10, offset: 0 },
  oddLineOffset: { min: -50, max: 50, scale: 20, offset: 1e3 }
});
var DEFAULT_VICE_SETTINGS = Object.freeze({
  brightness: 100,
  contrast: 125,
  saturation: 125,
  tint: 0,
  gamma: 1,
  blur: 50,
  scanlineShade: 75,
  oddLineOffset: -12.5,
  uOnlyDelayLine: false
});
var ODD_LINE_PHASE = 1250;
var MODELS = Object.freeze({ "vicii-normal": "8565", "vicii-first": "6569R1" });
function normalizeVICESettings(overrides = {}) {
  if (overrides === null || typeof overrides !== "object" || Array.isArray(overrides)) {
    throw new TypeError("VICE settings must be an object");
  }
  for (const key of Object.keys(overrides)) {
    if (!Object.hasOwn(DEFAULT_VICE_SETTINGS, key)) {
      throw new TypeError(`unknown VICE setting: ${key}`);
    }
  }
  const settings = { ...DEFAULT_VICE_SETTINGS, ...overrides };
  for (const [key, range] of Object.entries(RANGES)) {
    const value = settings[key];
    if (typeof value !== "number" || !Number.isFinite(value) || value < range.min || value > range.max) {
      throw new RangeError(`VICE ${key} must be a finite number from ${range.min} through ${range.max}`);
    }
  }
  if (typeof settings.uOnlyDelayLine !== "boolean") {
    throw new TypeError("VICE uOnlyDelayLine must be a Boolean");
  }
  return Object.freeze(settings);
}
var DEFAULT_CHIP_REVISION = "vicii-normal";
function validateChipRevision(value) {
  if (!Object.hasOwn(MODELS, value)) {
    throw new RangeError("chipRevision must be vicii-normal or vicii-first");
  }
  return value;
}
function viceResourceSettings(settings, chipRevision) {
  const model = MODELS[chipRevision];
  if (!model) {
    throw new RangeError("chipRevision must be vicii-normal or vicii-first");
  }
  const resources = { oddLinePhase: ODD_LINE_PHASE, uOnlyDelayLine: settings.uOnlyDelayLine, model };
  for (const [key, range] of Object.entries(RANGES)) {
    resources[key] = Math.round(range.offset + settings[key] * range.scale);
  }
  return resources;
}

// src/internal/crt-geom-deluxe/settings.js
var CRT_GEOM_DELUXE_RANGES = Object.freeze({
  brightness: Object.freeze({ min: 0.1, max: 2, step: 0.01 }),
  contrast: Object.freeze({ min: 0.1, max: 2, step: 0.05 }),
  saturation: Object.freeze({ min: 0, max: 4, step: 0.01 }),
  maskStrength: Object.freeze({ min: 0, max: 1, step: 0.05 }),
  maskBrightBoost: Object.freeze({ min: 0, max: 1, step: 0.05 }),
  spotSize: Object.freeze({ min: 0.1, max: 0.5, step: 0.01 }),
  spotGrowth: Object.freeze({ min: 0, max: 0.4, step: 0.01 }),
  rasterBloom: Object.freeze({ min: 0, max: 0.1, step: 1e-3 }),
  halation: Object.freeze({ min: 0, max: 0.3, step: 0.01 }),
  blurWidth: Object.freeze({ min: 0.1, max: 8, step: 0.1 }),
  radius: Object.freeze({ min: 0.5, max: 10, step: 0.1 }),
  crtGamma: Object.freeze({ min: 0.7, max: 4, step: 0.05 })
});
var DEFAULT_CRT_GEOM_DELUXE_SETTINGS = Object.freeze({
  curvature: false,
  brightness: 1,
  contrast: 1,
  saturation: 1,
  maskStrength: 0.4,
  maskBrightBoost: 0.4,
  spotSize: 0.3,
  spotGrowth: 0.1,
  rasterBloom: 0.01,
  halation: 0.1,
  blurWidth: 2,
  radius: 3.5,
  crtGamma: 2.4
});
function normalizeCRTGeomDeluxeSettings(overrides = {}) {
  if (overrides === null || typeof overrides !== "object" || Array.isArray(overrides)) {
    throw new TypeError("CRT-Geom Deluxe settings must be an object");
  }
  for (const key of Object.keys(overrides)) {
    if (!Object.hasOwn(DEFAULT_CRT_GEOM_DELUXE_SETTINGS, key)) {
      throw new TypeError(`unknown CRT-Geom Deluxe setting: ${key}`);
    }
  }
  const settings = { ...DEFAULT_CRT_GEOM_DELUXE_SETTINGS, ...overrides };
  for (const [key, range] of Object.entries(CRT_GEOM_DELUXE_RANGES)) {
    const value = settings[key];
    if (typeof value !== "number" || !Number.isFinite(value) || value < range.min || value > range.max) {
      throw new RangeError(`CRT-Geom Deluxe ${key} must be a finite number from ${range.min} through ${range.max}`);
    }
  }
  if (typeof settings.curvature !== "boolean") {
    throw new TypeError("CRT-Geom Deluxe curvature must be a Boolean");
  }
  return Object.freeze(settings);
}
function isCRTGeomDeluxeShaderPreset(settings) {
  return Object.keys(CRT_GEOM_DELUXE_RANGES).every(
    (key) => ["brightness", "contrast", "saturation"].includes(key) || settings[key] === DEFAULT_CRT_GEOM_DELUXE_SETTINGS[key]
  );
}

// src/internal/settings.js
var PREFIX = "crtGeomDeluxe";
var prefixed = (key) => PREFIX + key[0].toUpperCase() + key.slice(1);
var DELUXE_KEYS = Object.freeze(Object.fromEntries(Object.keys(DEFAULT_CRT_GEOM_DELUXE_SETTINGS).map((key) => [prefixed(key), key])));
var DEFAULT_DISPLAY_SETTINGS = Object.freeze({
  chipRevision: DEFAULT_CHIP_REVISION,
  ...DEFAULT_VICE_SETTINGS,
  ...Object.fromEntries(Object.entries(DELUXE_KEYS).map(([name, key]) => [name, DEFAULT_CRT_GEOM_DELUXE_SETTINGS[key]]))
});
function normalizeDisplaySettings(overrides = {}) {
  if (overrides === null || typeof overrides !== "object" || Array.isArray(overrides)) {
    throw new TypeError("settings must be an object");
  }
  const vice = {};
  const deluxe = {};
  let chipRevision = DEFAULT_CHIP_REVISION;
  for (const [name, value] of Object.entries(overrides)) {
    if (name === "chipRevision") chipRevision = validateChipRevision(value);
    else if (Object.hasOwn(DELUXE_KEYS, name)) deluxe[DELUXE_KEYS[name]] = value;
    else vice[name] = value;
  }
  return Object.freeze({
    chipRevision,
    ...normalizeVICESettings(vice),
    ...Object.fromEntries(Object.entries(normalizeCRTGeomDeluxeSettings(deluxe)).map(([key, value]) => [prefixed(key), value]))
  });
}
function viceSettings(settings) {
  return Object.fromEntries(Object.keys(DEFAULT_VICE_SETTINGS).map((key) => [key, settings[key]]));
}
function crtGeomDeluxeSettings(settings) {
  return Object.freeze(Object.fromEntries(Object.entries(DELUXE_KEYS).map(([name, key]) => [key, settings[name]])));
}

// src/internal/vice/presentation.js
var f = Math.fround;
var PAL_PIXEL_ASPECT = Math.fround(0.93650794);
function windowSize(textureWidth, textureHeight, scale, aspectMode, pixelAspect = PAL_PIXEL_ASPECT) {
  const width = Math.trunc(textureWidth * scale / 2);
  const height = Math.trunc(textureHeight * scale / 2);
  if (aspectMode === "off") {
    return { width, height };
  }
  return { width: Math.ceil(f(width * pixelAspect)), height };
}
function centers(start, end, limit) {
  const first = Math.min(limit, Math.max(0, Math.ceil(f(start - 0.5))));
  const last = Math.min(limit, Math.max(first, Math.ceil(f(end - 0.5))));
  return { first, count: last - first };
}
function geometry(textureWidth, textureHeight, viewWidth, viewHeight, aspectMode, deviceScale, pixelAspect) {
  const deviceWidth = viewWidth * deviceScale;
  const deviceHeight = viewHeight * deviceScale;
  const viewAspect = f(viewWidth / viewHeight);
  const aspect = f(f(textureWidth / textureHeight) * pixelAspect);
  let sx = 1;
  let sy = 1;
  if (aspectMode === "true") {
    if (aspect < viewAspect) {
      sx = f(aspect / viewAspect);
    } else {
      sy = f(viewAspect / aspect);
    }
  }
  const x0 = f(f(deviceWidth * f(1 - sx)) / 2);
  const x1 = f(f(deviceWidth * f(1 + sx)) / 2);
  const y0 = f(f(deviceHeight * f(1 - sy)) / 2);
  const y1 = f(f(deviceHeight * f(1 + sy)) / 2);
  const coordinate = (center, start, end, points, texels) => {
    const t = f(f(center - start) / f(end - start));
    return f(f(f(0.5 + f(t * (points - 1))) / points) * texels);
  };
  return {
    width: deviceWidth,
    height: deviceHeight,
    columns: centers(x0, x1, deviceWidth),
    rows: centers(y0, y1, deviceHeight),
    textureX: (x) => coordinate(f(x + 0.5), x0, x1, viewWidth, textureWidth),
    textureY: (y) => coordinate(f(y + 0.5), y0, y1, viewHeight, textureHeight)
  };
}
var B = f(1 / 3);
var C = f(1 / 3);
var NEAR = [f(f(12 - f(9 * B)) - f(6 * C)), f(f(-18 + f(12 * B)) + f(6 * C)), f(6 - f(2 * B))];
var FAR = [f(-B - f(6 * C)), f(f(6 * B) + f(30 * C)), f(f(-12 * B) - f(48 * C)), f(f(8 * B) + f(24 * C))];
function mitchellNetravali(x) {
  const ax = Math.abs(x);
  if (ax < 1) {
    return f(f(f(f(f(f(NEAR[0] * ax) * ax) * ax) + f(f(NEAR[1] * ax) * ax)) + NEAR[2]) / 6);
  }
  if (ax < 2) {
    const cubic = f(f(f(FAR[0] * ax) * ax) * ax);
    return f(f(f(f(cubic + f(f(FAR[1] * ax) * ax)) + f(FAR[2] * ax)) + FAR[3]) / 6);
  }
  return 0;
}
function taps(coordinates, texels) {
  const index = new Int32Array(coordinates.length * 4);
  const weight = new Float32Array(coordinates.length * 4);
  coordinates.forEach((p, c) => {
    const shifted = f(p + 0.5);
    const n = Math.floor(shifted);
    const fraction = f(shifted - n);
    const w = [
      mitchellNetravali(f(fraction + 1)),
      mitchellNetravali(fraction),
      mitchellNetravali(f(1 - fraction)),
      mitchellNetravali(f(2 - fraction))
    ];
    const sum = f(f(f(w[0] + w[1]) + w[2]) + w[3]);
    for (let k = 0; k < 4; k++) {
      index[c * 4 + k] = Math.min(Math.max(n - 2 + k, 0), texels - 1);
      weight[c * 4 + k] = f(w[k] / sum);
    }
  });
  return { index, weight };
}
var UNIT = Float32Array.from({ length: 256 }, (_, v) => f(v / 255));
function toByte(value) {
  return Math.round(f(255 * Math.min(1, Math.max(0, value))));
}
function isUnfiltered(scale, aspectMode, deviceScale) {
  if (!Number.isSafeInteger(deviceScale) || deviceScale < 1) {
    throw new RangeError(`invalid device scale: ${deviceScale}`);
  }
  return scale === 2 && aspectMode === "off" && deviceScale === 1;
}
function presentationTaps(frame, scale, aspectMode, deviceScale = 1, pixelAspect = PAL_PIXEL_ASPECT) {
  const view = windowSize(frame.width, frame.height, scale, aspectMode, pixelAspect);
  const g = geometry(frame.width, frame.height, view.width, view.height, aspectMode, deviceScale, pixelAspect);
  const { columns, rows } = g;
  const empty = columns.count === 0 || rows.count === 0;
  return {
    width: g.width,
    height: g.height,
    columns,
    rows,
    columnTaps: empty ? null : taps(Array.from({ length: columns.count }, (_, i) => g.textureX(columns.first + i)), frame.width),
    rowTaps: empty ? null : taps(Array.from({ length: rows.count }, (_, i) => g.textureY(rows.first + i)), frame.height)
  };
}
function presentVICEFrame(frame, scale, aspectMode, deviceScale = 1, pixelAspect = PAL_PIXEL_ASPECT) {
  if (isUnfiltered(scale, aspectMode, deviceScale)) {
    return frame;
  }
  const { width, height, columns, rows, columnTaps, rowTaps } = presentationTaps(frame, scale, aspectMode, deviceScale, pixelAspect);
  const rgba = new Uint8ClampedArray(width * height * 4);
  if (columns.count === 0 || rows.count === 0) {
    return { width, height, rgba };
  }
  const imageWidth = columns.count;
  const source = frame.rgba;
  const horizontal = new Float32Array(frame.height * imageWidth * 3);
  for (let y = 0; y < frame.height; y++) {
    const sourceRow = y * frame.width * 4;
    let o = y * imageWidth * 3;
    for (let j = 0; j < imageWidth; j++, o += 3) {
      let r = 0;
      let gr = 0;
      let b = 0;
      for (let k = j * 4; k < j * 4 + 4; k++) {
        const w = columnTaps.weight[k];
        const i = sourceRow + columnTaps.index[k] * 4;
        r = f(r + f(w * UNIT[source[i]]));
        gr = f(gr + f(w * UNIT[source[i + 1]]));
        b = f(b + f(w * UNIT[source[i + 2]]));
      }
      horizontal[o] = r;
      horizontal[o + 1] = gr;
      horizontal[o + 2] = b;
    }
  }
  for (let row = 0; row < rows.count; row++) {
    let o = ((rows.first + row) * width + columns.first) * 4;
    for (let x = 0; x < imageWidth; x++, o += 4) {
      let r = 0;
      let gr = 0;
      let b = 0;
      for (let k = row * 4; k < row * 4 + 4; k++) {
        const w = rowTaps.weight[k];
        const i = (rowTaps.index[k] * imageWidth + x) * 3;
        r = f(r + f(w * horizontal[i]));
        gr = f(gr + f(w * horizontal[i + 1]));
        b = f(b + f(w * horizontal[i + 2]));
      }
      rgba[o] = toByte(r);
      rgba[o + 1] = toByte(gr);
      rgba[o + 2] = toByte(b);
      rgba[o + 3] = 255;
    }
  }
  return { width, height, rgba };
}

// src/internal/geometry.js
var f2 = Math.fround;
var PIXEL_ASPECT_PRESETS = Object.freeze({
  square: 1,
  c64: PAL_PIXEL_ASPECT,
  "amiga-pal": f2(7.375 / 7.09379),
  "amiga-ntsc": f2(6 / 7),
  snes: f2(8 / 7),
  "mega-drive": f2(32 / 35),
  "neo-geo": f2(45 / 44),
  vga: f2(5 / 6)
});
var DEFAULT_PIXEL_ASPECT = "auto";
function activePixelAspect(value, pictureKind) {
  return value !== "auto" ? value : pictureKind === "c64" ? "c64" : "square";
}
function pixelAspectValue(choice, pictureKind) {
  const value = activePixelAspect(choice, pictureKind);
  if (typeof value === "string" && Object.hasOwn(PIXEL_ASPECT_PRESETS, value)) {
    return PIXEL_ASPECT_PRESETS[value];
  }
  const aspect = typeof value === "number" ? f2(value) : NaN;
  if (!Number.isFinite(aspect) || aspect < 0.25 || aspect > 4) {
    throw new RangeError(`pixel aspect must be auto, ${Object.keys(PIXEL_ASPECT_PRESETS).join(", ")}, or a number from 0.25 through 4`);
  }
  return aspect;
}
function outputScale(output) {
  return validateOutput(output) === "2x" ? 2 : 3;
}
function outputGeometry(output, { width, height }, aspectCorrection, pixelAspect = PAL_PIXEL_ASPECT) {
  const scale = outputScale(output);
  const aspectMode = aspectCorrection && pixelAspect !== 1 ? "true" : "off";
  return { scale, aspectMode, pixelAspect, ...windowSize(2 * width, 2 * height, scale, aspectMode, pixelAspect) };
}

// src/internal/vice/engine.js
var f3 = Math.fround;
var F = (decimal) => Math.fround(Number(decimal));
var M = (luminance, evenAngle, evenAmplitude, oddAngle, oddAmplitude, sign) => ({
  luminance,
  evenAngle,
  evenAmplitude,
  oddAngle,
  oddAmplitude,
  sign
});
var MEASUREMENTS_6569 = [
  M("0.000", "0", "0.000", "0", "0.000", 0),
  M("1.000", "0", "0.000", "0", "0.000", 0),
  M("0.306", "89.00", "0.202", "102.00", "0.232", 1),
  M("0.639", "89.25", "0.191", "101.75", "0.228", -1),
  M("0.363", "-131.50", "0.226", "-120.50", "0.211", -1),
  M("0.500", "235.45", "0.222", "247.95", "0.205", 1),
  M("0.237", "-372.40", "0.234", "3.60", "0.200", 1),
  M("0.763", "-11.40", "0.231", "2.60", "0.191", -1),
  M("0.363", "-58.00", "0.213", "-45.50", "0.221", -1),
  M("0.237", "140.00", "0.226", "153.00", "0.202", 1),
  M("0.500", "89.00", "0.202", "102.00", "0.232", 1),
  M("0.306", "0", "0.000", "0", "0.000", 0),
  M("0.461", "0", "0.000", "0", "0.000", 0),
  M("0.763", "-124.55", "0.222", "-112.05", "0.205", 1),
  M("0.461", "-372.40", "0.234", "3.60", "0.200", 1),
  M("0.639", "0", "0.000", "0", "0.000", 0)
];
var MEASUREMENTS_8565 = [
  M("0.000", "0", "0.000", "0", "0.000", 0),
  M("1.000", "0", "0.000", "0", "0.000", 0),
  M("0.306", "93.50", "0.212", "111.50", "0.215", 1),
  M("0.639", "93.00", "0.215", "110.00", "0.217", -1),
  M("0.363", "-137.00", "0.214", "-121.00", "0.213", -1),
  M("0.500", "231.70", "0.216", "245.70", "0.212", 1),
  M("0.237", "-384.40", "0.215", "-5.40", "0.213", 1),
  M("0.763", "-10.40", "0.215", "-19.40", "0.214", -1),
  M("0.363", "-60.00", "0.211", "-48.00", "0.215", -1),
  M("0.237", "146.50", "0.212", "145.50", "0.213", 1),
  M("0.500", "93.50", "0.212", "111.50", "0.215", 1),
  M("0.306", "0", "0.000", "0", "0.000", 0),
  M("0.461", "0", "0.000", "0", "0.000", 0),
  M("0.763", "-128.30", "0.216", "-114.30", "0.212", 1),
  M("0.461", "-384.40", "0.215", "-5.40", "0.213", 1),
  M("0.639", "0", "0.000", "0", "0.000", 0)
];
var R1_LUMINANCES = [
  "0.000",
  "1.000",
  "0.237",
  "0.763",
  "0.500",
  "0.500",
  "0.237",
  "0.763",
  "0.500",
  "0.237",
  "0.500",
  "0.237",
  "0.500",
  "0.763",
  "0.500",
  "0.763"
];
var MEASUREMENTS = {
  "6569R1": MEASUREMENTS_6569.map((m, i) => ({ ...m, luminance: R1_LUMINANCES[i] })),
  "6569": MEASUREMENTS_6569,
  "8565": MEASUREMENTS_8565
};
var VICE_MODELS = Object.freeze(Object.keys(MEASUREMENTS));
function lineColor(m, odd) {
  const y = f3(Number(m.luminance) * 256);
  const amplitude = f3(Number(odd ? m.oddAmplitude : m.evenAmplitude) * 256);
  const a = f3(amplitude / F("1.75"));
  const t = f3(F(odd ? m.oddAngle : m.evenAngle) + (odd ? 180 : 0));
  const radiansPerDegree = Math.PI / 180;
  const u = f3(a * Math.cos(t * radiansPerDegree));
  const v = f3(a * Math.sin(t * radiansPerDegree));
  let p = f3(u / F("0.493111"));
  let q = f3(v / F("0.877283"));
  if (m.sign === 0) {
    p = 0;
    q = 0;
  } else if (m.sign === -1) {
    p = -p;
    q = -q;
  }
  return { y, p, q };
}
var LINES = Object.fromEntries(
  Object.entries(MEASUREMENTS).map(([model, measurements]) => [
    model,
    {
      even: measurements.map((m) => lineColor(m, false)),
      odd: measurements.map((m) => lineColor(m, true))
    }
  ])
);
function evenLineColors(model) {
  return LINES[model].even;
}
function truncated(x) {
  if (Number.isNaN(x)) return 0;
  if (x === Infinity) return 2147483647;
  if (x === -Infinity) return -2147483648;
  const t = Math.trunc(x);
  if (t >= 2147483648) return 2147483647;
  if (t < -2147483648) return -2147483648;
  return t;
}
function toneCurve(s) {
  const brightness = f3((s.brightness - 1e3) * F("0.128"));
  const contrast = f3(s.contrast / 1e3);
  const gamma = f3(s.gamma / 1e3);
  const shade = f3(s.scanlineShade / 1e3);
  const factor = Math.pow(255, f3(1 - gamma));
  const g = (x) => {
    const x1 = f3(f3(x + brightness) * contrast);
    if (x1 <= 0) return 0;
    return Math.max(0, f3(factor * Math.pow(x1, gamma)));
  };
  return { g, shade };
}
var FULL_COLOR = (() => {
  const contrast = 1250 / 1e3;
  const saturation = 1250 / 1e3;
  const [kr, kg, kb] = [0.299, 0.587, 0.114];
  const p = contrast * 1.772 * saturation;
  const q = contrast * 1.402 * saturation;
  return Object.freeze({
    yR: f3(kr / contrast),
    yG: f3(kg / contrast),
    yB: f3(kb / contrast),
    pR: f3(-kr / p),
    pG: f3(-kg / p),
    pB: f3((1 - kb) / p),
    qR: f3((1 - kr) / q),
    qG: f3(-kg / q),
    qB: f3(-kb / q)
  });
})();
function fullColorLineColor(r, g, b) {
  const k = FULL_COLOR;
  return {
    y: f3(f3(f3(k.yR * r) + f3(k.yG * g)) + f3(k.yB * b)),
    p: f3(f3(f3(k.pR * r) + f3(k.pG * g)) + f3(k.pB * b)),
    q: f3(f3(f3(k.qR * r) + f3(k.qG * g)) + f3(k.qB * b))
  };
}
var fullColorPictures = /* @__PURE__ */ new WeakMap();
function fullColorEntries(picture) {
  let result = fullColorPictures.get(picture);
  if (!result) {
    result = Object.freeze(entriesOf(picture));
    fullColorPictures.set(picture, result);
  }
  return result;
}
function entriesOf({ width, height, rgba }) {
  const entries = new Uint32Array(width * height);
  const entryOfColor = /* @__PURE__ */ new Map([[0, 0]]);
  const colors = [fullColorLineColor(0, 0, 0)];
  for (let i = 0, o = 0; i < entries.length; i++, o += 4) {
    const key = rgba[o] | rgba[o + 1] << 8 | rgba[o + 2] << 16;
    let entry = entryOfColor.get(key);
    if (entry === void 0) {
      entry = colors.length;
      entryOfColor.set(key, entry);
      colors.push(fullColorLineColor(rgba[o], rgba[o + 1], rgba[o + 2]));
    }
    entries[i] = entry;
  }
  return { entries, colors };
}
function makeTables(s, fullColor = null) {
  const chromaScale = f3(f3(s.saturation * F("0.256")) * F("1.75"));
  const tint = truncated(f3(f3(s.tint * F("0.025")) - 25));
  const ws = Math.trunc(64 * s.blur / 1e3) | 0;
  const oddLineGain = truncated(f3(f3(f3(s.oddLineOffset * F("0.00075")) + F("0.25")) * 32));
  const { even, odd } = fullColor ? { even: fullColor, odd: null } : LINES[s.model];
  const luma = Int32Array.from(even, (c) => truncated(f3(c.y * 256)));
  const curve = toneCurve(s);
  const picture = new Uint8Array(768);
  for (let k = -256; k <= 511; k++) {
    picture[k + 256] = Math.min(255, truncated(curve.g(k)));
  }
  const between = new Uint8Array(1536);
  for (let n = -512; n <= 1023; n++) {
    between[n + 512] = Math.min(255, truncated(f3(curve.g(f3(n / 2)) * curve.shade)));
  }
  const evenU = Int32Array.from(even, (c) => truncated(f3(c.p * chromaScale)));
  const evenV = Int32Array.from(even, (c) => truncated(f3(f3(c.q + tint) * chromaScale)));
  return {
    chromaScale,
    tint,
    sideWeight: ws,
    centerWeight: 255 - 2 * ws | 0,
    side: luma.map((l) => Math.imul(l, ws)),
    center: luma.map((l) => Math.imul(l, 255 - 2 * ws | 0)),
    evenU,
    evenV,
    oddU: odd ? Int32Array.from(odd, (c) => 0 - truncated(f3(c.p * chromaScale)) | 0) : evenU,
    oddV: odd ? Int32Array.from(odd, (c) => 0 - truncated(f3(f3(c.q - tint) * chromaScale)) | 0) : evenV,
    oddLineGain,
    picture,
    between
  };
}
function firstRasterLine(width, height) {
  if (width === 384 && height === 272) return 16;
  if (width === 408 && height === 293) return 8;
  return 51;
}
function renderVICEFrame(picture, settings, rasterLine = firstRasterLine(picture.width, picture.height)) {
  const { width, height } = picture;
  const fullColor = picture.rgba ? fullColorEntries(picture) : null;
  const t = makeTables(settings, fullColor?.colors);
  const isOdd = (y) => (rasterLine + y & 1) !== 0;
  const margin = 2 * width + 2;
  const pixels = new (fullColor ? Uint32Array : Uint8Array)(width * height + 2 * margin);
  if (fullColor) {
    pixels.set(fullColor.entries, margin);
  } else {
    for (let i = 0; i < picture.indices.length; i++) pixels[margin + i] = Math.min(picture.indices[i], 15);
  }
  const start = (y) => (y + 2) * width + 2;
  const outputWidth = 2 * width;
  const rgba = new Uint8ClampedArray(outputWidth * 2 * height * 4);
  const luma = new Int32Array(width + 1);
  const u = new Int32Array(width + 1);
  const v = new Int32Array(width + 1);
  function chromaSums(y, odd, sumU, sumV) {
    const uTable = odd ? t.oddU : t.evenU;
    const vTable = odd ? t.oddV : t.evenV;
    const s0 = start(y);
    for (let x = 0; x <= width; x++) {
      let a = 0;
      let b = 0;
      for (let k = s0 + x - 2; k <= s0 + x + 1; k++) {
        a = a + uTable[pixels[k]] | 0;
        b = b + vTable[pixels[k]] | 0;
      }
      sumU[x] = a;
      sumV[x] = b;
    }
  }
  function channelRow(y, sumU, sumV, previousU2, previousV2, odd, row) {
    const s0 = start(y);
    const q = odd ? t.oddLineGain : 32;
    for (let x = 0; x <= width; x++) {
      luma[x] = (t.side[pixels[s0 + x - 1]] + t.center[pixels[s0 + x]] | 0) + t.side[pixels[s0 + x + 1]] | 0;
      u[x] = Math.imul(sumU[x] + previousU2[x] | 0, q);
      v[x] = settings.uOnlyDelayLine ? Math.imul(sumV[x] + sumV[x] | 0, q) : Math.imul(sumV[x] + previousV2[x] | 0, q);
    }
    for (let j = 0; j < outputWidth; j++) {
      const x = j >> 1;
      let L, U, V;
      if ((j & 1) === 0) {
        L = luma[x];
        U = u[x];
        V = v[x];
      } else {
        L = (luma[x] + luma[x + 1] | 0) >> 1;
        U = (u[x] + u[x + 1] | 0) >> 1;
        V = (v[x] + v[x + 1] | 0) >> 1;
      }
      row.r[j] = wrap16((L + V | 0) >> 16);
      row.b[j] = wrap16((L + U | 0) >> 16);
      row.g[j] = wrap16((L - ((Math.imul(50, U) + Math.imul(130, V) | 0) >> 8) | 0) >> 16);
    }
  }
  function writeRows(y, current2, next2) {
    let o = 2 * y * outputWidth * 4;
    for (let j = 0; j < outputWidth; j++, o += 4) {
      rgba[o] = t.picture[clamp(current2.r[j], -256, 511) + 256];
      rgba[o + 1] = t.picture[clamp(current2.g[j], -256, 511) + 256];
      rgba[o + 2] = t.picture[clamp(current2.b[j], -256, 511) + 256];
      rgba[o + 3] = 255;
    }
    for (let j = 0; j < outputWidth; j++, o += 4) {
      rgba[o] = t.between[clamp(current2.r[j] + next2.r[j] | 0, -512, 1023) + 512];
      rgba[o + 1] = t.between[clamp(current2.g[j] + next2.g[j] | 0, -512, 1023) + 512];
      rgba[o + 2] = t.between[clamp(current2.b[j] + next2.b[j] | 0, -512, 1023) + 512];
      rgba[o + 3] = 255;
    }
  }
  const sums = () => new Int32Array(width + 1);
  const channels = () => ({
    r: new Int32Array(outputWidth),
    g: new Int32Array(outputWidth),
    b: new Int32Array(outputWidth)
  });
  let previousU = sums();
  let previousV = sums();
  let currentU = sums();
  let currentV = sums();
  chromaSums(rasterLine > 0 ? -1 : 0, isOdd(-1), previousU, previousV);
  let current = channels();
  let next = channels();
  for (let y = 0; y <= height; y++) {
    const odd = isOdd(y);
    if (y < height) {
      chromaSums(y, odd, currentU, currentV);
      channelRow(y, currentU, currentV, previousU, previousV, odd, next);
      [previousU, currentU] = [currentU, previousU];
      [previousV, currentV] = [currentV, previousV];
    } else {
      chromaSums(y - 1, odd, currentU, currentV);
      channelRow(y - 1, currentU, currentV, previousU, previousV, odd, next);
    }
    if (y > 0) writeRows(y - 1, current, next);
    [current, next] = [next, current];
  }
  return { width: outputWidth, height: 2 * height, rgba };
}
function wrap16(value) {
  return value << 16 >> 16;
}
function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

// src/internal/webgl-context.js
var VERTEX = `#version 300 es
// One triangle that covers the viewport.
void main() {
  vec2 corner = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`;
var WebGLUnavailable = class extends Error {
};
function createContext(document2) {
  const canvas = document2.createElement("canvas");
  canvas.width = canvas.height = 1;
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: false,
    powerPreference: "default"
  });
  if (!gl) {
    return null;
  }
  let lost = false;
  let generation = 0;
  let prepared = -1;
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    lost = true;
    generation += 1;
  });
  canvas.addEventListener("webglcontextrestored", () => {
    lost = false;
  });
  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new WebGLUnavailable(gl.getShaderInfoLog(shader) ?? "shader compilation failed");
    }
    return shader;
  }
  function texture(unit) {
    const result = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, result);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return result;
  }
  function upload(unit, handle, internalFormat, width, height, format, type, data) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, handle);
    gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, width, height, 0, format, type, data);
  }
  return {
    canvas,
    gl,
    get usable() {
      return !lost && !gl.isContextLost();
    },
    get generation() {
      return generation;
    },
    // The largest texture or viewport side the context takes.
    get limit() {
      return Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), ...gl.getParameter(gl.MAX_VIEWPORT_DIMS));
    },
    // Sets the state every pass assumes, once per context.
    prepare() {
      if (prepared === generation) {
        return;
      }
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.pixelStorei(gl.PACK_ALIGNMENT, 1);
      gl.disable(gl.BLEND);
      gl.disable(gl.DITHER);
      gl.bindVertexArray(gl.createVertexArray());
      prepared = generation;
    },
    // A program of the full-viewport triangle and a fragment shader, with its samplers bound to their units.
    program(fragment, units) {
      const result = gl.createProgram();
      gl.attachShader(result, compile(gl.VERTEX_SHADER, VERTEX));
      gl.attachShader(result, compile(gl.FRAGMENT_SHADER, fragment));
      gl.linkProgram(result);
      if (!gl.getProgramParameter(result, gl.LINK_STATUS)) {
        throw new WebGLUnavailable(gl.getProgramInfoLog(result) ?? "program link failed");
      }
      const uniforms = new Proxy({}, { get: (cache, name) => cache[name] ??= gl.getUniformLocation(result, name) });
      gl.useProgram(result);
      for (const [sampler, unit] of Object.entries(units)) {
        gl.uniform1i(uniforms[sampler], unit);
      }
      return { program: result, uniforms };
    },
    texture,
    upload,
    // A render target texture and its framebuffer, resized on demand.
    target(unit, internalFormat, format, type) {
      const handle = texture(unit);
      const framebuffer = gl.createFramebuffer();
      let size = "";
      return {
        handle,
        framebuffer,
        resize(width, height) {
          if (size === `${width}x${height}`) {
            return;
          }
          upload(unit, handle, internalFormat, width, height, format, type, null);
          gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, handle, 0);
          if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
            throw new WebGLUnavailable("incomplete framebuffer");
          }
          size = `${width}x${height}`;
        }
      };
    },
    // Grows the canvas to hold an output of width x height. Returns false when the drawing buffer cannot.
    fit(width, height) {
      if (canvas.width < width || canvas.height < height) {
        canvas.width = Math.max(canvas.width, width);
        canvas.height = Math.max(canvas.height, height);
      }
      return gl.drawingBufferWidth >= canvas.width && gl.drawingBufferHeight >= canvas.height;
    },
    // Copies the output in the canvas's bottom-left corner into a 2D context at its origin.
    copy(context, width, height) {
      context.drawImage(canvas, 0, canvas.height - height, width, height, 0, 0, width, height);
    },
    // The output's RGBA bytes, top row first.
    read(width, height) {
      const bottomUp = new Uint8Array(width * height * 4);
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, bottomUp);
      const rgba = new Uint8ClampedArray(bottomUp.length);
      const row = width * 4;
      for (let y = 0; y < height; y++) {
        rgba.set(bottomUp.subarray((height - 1 - y) * row, (height - y) * row), y * row);
      }
      return rgba;
    }
  };
}
var shared;
function sharedWebGLContext() {
  if (shared === void 0) {
    shared = null;
    try {
      shared = typeof document === "undefined" ? null : createContext(document);
    } catch {
      shared = null;
    }
  }
  return shared;
}

// src/internal/vice/webgl.js
var INTEGER_HELPERS = `
int add(int a, int b) { return int(uint(a) + uint(b)); }
int subtract(int a, int b) { return int(uint(a) - uint(b)); }
int multiply(int a, int b) { return int(uint(a) * uint(b)); }
int shiftRight(int value, int bits) { return value >= 0 ? value >> bits : ~((~value) >> bits); }
int wrap16(int value) {
  int low = int(uint(value) & 0xffffu);
  return low >= 0x8000 ? low - 0x10000 : low;
}`;
var CHANNELS = `#version 300 es
precision highp float;
precision highp int;
precision highp usampler2D;

uniform usampler2D indices;
uniform highp isampler2D entryTable;
uniform int fullColor;
uniform int width;
uniform int height;
uniform int firstRasterLine;
uniform int oddLineGain;
uniform int uOnlyDelayLine;
uniform int side[16];
uniform int center[16];
uniform int evenU[16];
uniform int evenV[16];
uniform int oddU[16];
uniform int oddV[16];
out ivec4 channels;
${INTEGER_HELPERS}

bool isOddRow(int row) {
  return ((firstRasterLine + row) & 1) != 0;
}

// VICE's draw buffer: rows back to back, so a column beyond either end of a
// row is the adjacent row's, and entry 0 on the lines around the frame. An
// entry is a color index, or a full-color picture's color, black first.
int pixel(int row, int column) {
  int position = row * width + column;
  if (position < 0 || position >= width * height) {
    return 0;
  }
  uint index = texelFetch(indices, ivec2(position % width, position / width), 0).r;
  return fullColor != 0 ? int(index) : int(min(index, 15u));
}

// A full-color entry's side and center luma and its U and V, the same on both
// line kinds, 1024 entries to a row.
ivec4 entry(int index) {
  return texelFetch(entryTable, ivec2(index & 1023, index >> 10), 0);
}

int sideOf(int index) {
  return fullColor != 0 ? entry(index).x : side[index];
}

int centerOf(int index) {
  return fullColor != 0 ? entry(index).y : center[index];
}

ivec2 chromaSums(int row, bool odd, int x) {
  int u = 0;
  int v = 0;
  for (int k = -2; k <= 1; k++) {
    int index = pixel(row, x + k);
    if (fullColor != 0) {
      ivec4 value = entry(index);
      u = add(u, value.z);
      v = add(v, value.w);
    } else {
      u = add(u, odd ? oddU[index] : evenU[index]);
      v = add(v, odd ? oddV[index] : evenV[index]);
    }
  }
  return ivec2(u, v);
}

// Luma, U, and V of channel row y at column x. The row after the last repeats
// the last row with the next raster line's tables and gain.
ivec3 signalAt(int y, int x) {
  int pixelRow = y < height ? y : height - 1;
  bool odd = isOddRow(y);
  int gain = odd ? oddLineGain : 32;
  ivec2 sums = chromaSums(pixelRow, odd, x);
  int previousRow = y > 0 ? y - 1 : (firstRasterLine > 0 ? -1 : 0);
  ivec2 previous = chromaSums(previousRow, isOddRow(y - 1), x);
  int luma = add(add(sideOf(pixel(pixelRow, x - 1)), centerOf(pixel(pixelRow, x))), sideOf(pixel(pixelRow, x + 1)));
  int u = multiply(add(sums.x, previous.x), gain);
  int v = uOnlyDelayLine != 0 ? multiply(add(sums.y, sums.y), gain) : multiply(add(sums.y, previous.y), gain);
  return ivec3(luma, u, v);
}

void main() {
  ivec2 position = ivec2(gl_FragCoord.xy);
  int x = position.x / 2;
  ivec3 value = signalAt(position.y, x);
  if ((position.x & 1) != 0) {
    ivec3 next = signalAt(position.y, x + 1);
    value = ivec3(shiftRight(add(value.x, next.x), 1), shiftRight(add(value.y, next.y), 1),
      shiftRight(add(value.z, next.z), 1));
  }
  int r = wrap16(shiftRight(add(value.x, value.z), 16));
  int b = wrap16(shiftRight(add(value.x, value.y), 16));
  int g = wrap16(shiftRight(subtract(value.x, shiftRight(add(multiply(50, value.y), multiply(130, value.z)), 8)), 16));
  channels = ivec4(r, g, b, 0);
}`;
var FRAME = `#version 300 es
precision highp float;
precision highp int;
precision highp isampler2D;
precision highp usampler2D;

uniform isampler2D channels;
uniform usampler2D pictureCurve;
uniform usampler2D betweenCurve;
out uvec4 frame;
${INTEGER_HELPERS}

uint picture(int channel) {
  return texelFetch(pictureCurve, ivec2(clamp(channel, -256, 511) + 256, 0), 0).r;
}

uint between(int sum) {
  return texelFetch(betweenCurve, ivec2(clamp(sum, -512, 1023) + 512, 0), 0).r;
}

void main() {
  ivec2 position = ivec2(gl_FragCoord.xy);
  int row = position.y / 2;
  ivec4 current = texelFetch(channels, ivec2(position.x, row), 0);
  if ((position.y & 1) == 0) {
    frame = uvec4(picture(current.r), picture(current.g), picture(current.b), 255u);
  } else {
    ivec4 next = texelFetch(channels, ivec2(position.x, row + 1), 0);
    frame = uvec4(between(add(current.r, next.r)), between(add(current.g, next.g)),
      between(add(current.b, next.b)), 255u);
  }
}`;
var PRESENT = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp isampler2D;
precision highp usampler2D;

uniform usampler2D frame;
uniform isampler2D columnIndices;
uniform sampler2D columnWeights;
uniform isampler2D rowIndices;
uniform sampler2D rowWeights;
uniform sampler2D unitValues;
uniform int outputHeight;
uniform ivec2 firstPixel;
uniform ivec2 pixelCount;
uniform int unfiltered;
// Always 0, but unknown to the compiler; see product().
uniform uint zero;
out vec4 color;

float unit(uint value) {
  return texelFetch(unitValues, ivec2(int(value), 0), 0).r;
}

// Each product rounds before it is added, as on the CPU; a fused multiply-add
// rounds once and moves presented pixels by 1. GLSL ES cannot turn fusing off,
// and the drivers' fast math reassociates arithmetic barriers such as a
// multiplication by a uniform one, so the product's bits pass through an
// integer exclusive or with a uniform zero: only a rounded float32 has bits.
float product(float weight, float value) {
  return uintBitsToFloat(floatBitsToUint(weight * value) ^ zero);
}

// Rounds half away from zero, as the CPU's Math.round does for these values.
// The scaled value is a product too: fused into the subtraction below, it
// would round half a step the CPU has already rounded up. scaled - whole is
// exact for any scaled in 0...255.
float unitByte(float value) {
  float scaled = product(255.0, clamp(value, 0.0, 1.0));
  float whole = floor(scaled);
  return scaled - whole >= 0.5 ? whole + 1.0 : whole;
}

void main() {
  // The canvas's first row is the framebuffer's last.
  ivec2 position = ivec2(int(gl_FragCoord.x), outputHeight - 1 - int(gl_FragCoord.y));
  if (unfiltered != 0) {
    color = vec4(texelFetch(frame, position, 0)) / 255.0;
    return;
  }
  ivec2 local = position - firstPixel;
  if (any(lessThan(local, ivec2(0))) || any(greaterThanEqual(local, pixelCount))) {
    color = vec4(0.0);
    return;
  }
  ivec4 columns = texelFetch(columnIndices, ivec2(local.x, 0), 0);
  vec4 columnWeight = texelFetch(columnWeights, ivec2(local.x, 0), 0);
  ivec4 rows = texelFetch(rowIndices, ivec2(local.y, 0), 0);
  vec4 rowWeight = texelFetch(rowWeights, ivec2(local.y, 0), 0);
  float r = 0.0;
  float g = 0.0;
  float b = 0.0;
  for (int k = 0; k < 4; k++) {
    float hr = 0.0;
    float hg = 0.0;
    float hb = 0.0;
    for (int m = 0; m < 4; m++) {
      uvec4 texel = texelFetch(frame, ivec2(columns[m], rows[k]), 0);
      float w = columnWeight[m];
      hr = hr + product(w, unit(texel.r));
      hg = hg + product(w, unit(texel.g));
      hb = hb + product(w, unit(texel.b));
    }
    float w = rowWeight[k];
    r = r + product(w, hr);
    g = g + product(w, hg);
    b = b + product(w, hb);
  }
  color = vec4(unitByte(r), unitByte(g), unitByte(b), 255.0) / 255.0;
}`;
var UNITS = Object.freeze({
  indices: 0,
  channels: 1,
  pictureCurve: 2,
  betweenCurve: 3,
  frame: 4,
  columnIndices: 5,
  columnWeights: 6,
  rowIndices: 7,
  rowWeights: 8,
  unitValues: 9,
  entryTable: 10
});
var CACHED_IMAGES = 8;
var TABLE_WIDTH = 1024;
function createRenderer(context) {
  const { gl } = context;
  let resources = null;
  let failed = false;
  const units = (names) => Object.fromEntries(names.map((name) => [name, UNITS[name]]));
  function createResources() {
    context.prepare();
    const channels = context.program(CHANNELS, units(["indices", "entryTable"]));
    const frame = context.program(FRAME, units(["channels", "pictureCurve", "betweenCurve"]));
    const present = context.program(
      PRESENT,
      units(["frame", "columnIndices", "columnWeights", "rowIndices", "rowWeights", "unitValues"])
    );
    gl.uniform1ui(present.uniforms.zero, 0);
    const curves = { picture: context.texture(UNITS.pictureCurve), between: context.texture(UNITS.betweenCurve) };
    const taps2 = {
      columnIndices: context.texture(UNITS.columnIndices),
      columnWeights: context.texture(UNITS.columnWeights),
      rowIndices: context.texture(UNITS.rowIndices),
      rowWeights: context.texture(UNITS.rowWeights)
    };
    const unitValues = context.texture(UNITS.unitValues);
    context.upload(UNITS.unitValues, unitValues, gl.R32F, 256, 1, gl.RED, gl.FLOAT, UNIT);
    return {
      generation: context.generation,
      unitValues,
      limit: context.limit,
      channels,
      frame,
      present,
      curves,
      taps: taps2,
      entryTable: context.texture(UNITS.entryTable),
      channelRows: context.target(UNITS.channels, gl.RGBA16I, gl.RGBA_INTEGER, gl.SHORT),
      frameTexture: context.target(UNITS.frame, gl.RGBA8UI, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE),
      images: /* @__PURE__ */ new Map(),
      boundImage: null,
      tablesKey: null,
      tablesPicture: null,
      tapsKey: null
    };
  }
  function bindImage(state, image) {
    let handle = state.images.get(image);
    if (handle) {
      state.images.delete(image);
    } else {
      handle = context.texture(UNITS.indices);
      if (image.rgba) {
        const { entries } = fullColorEntries(image);
        context.upload(UNITS.indices, handle, gl.R32UI, image.width, image.height, gl.RED_INTEGER, gl.UNSIGNED_INT, entries);
      } else {
        context.upload(UNITS.indices, handle, gl.R8UI, image.width, image.height, gl.RED_INTEGER, gl.UNSIGNED_BYTE, image.indices);
      }
      if (state.images.size >= CACHED_IMAGES) {
        const [oldest, oldestHandle] = state.images.entries().next().value;
        state.images.delete(oldest);
        gl.deleteTexture(oldestHandle);
      }
      state.boundImage = null;
    }
    state.images.set(image, handle);
    if (state.boundImage !== image) {
      gl.activeTexture(gl.TEXTURE0 + UNITS.indices);
      gl.bindTexture(gl.TEXTURE_2D, handle);
      state.boundImage = image;
    }
  }
  function setTables(state, settings, image) {
    const key = JSON.stringify(settings);
    const picture = image.rgba ? image : null;
    if (state.tablesKey === key && state.tablesPicture === picture) {
      return;
    }
    const colors = picture ? fullColorEntries(picture).colors : null;
    const tables = makeTables(settings, colors);
    const { uniforms } = state.channels;
    gl.useProgram(state.channels.program);
    gl.uniform1i(uniforms.fullColor, picture ? 1 : 0);
    if (picture) {
      const rows = Math.ceil(colors.length / TABLE_WIDTH);
      const entries = new Int32Array(TABLE_WIDTH * rows * 4);
      for (let i = 0; i < colors.length; i++) {
        entries.set([tables.side[i], tables.center[i], tables.evenU[i], tables.evenV[i]], i * 4);
      }
      if (rows > state.limit) {
        throw new WebGLUnavailable("too many colors for the entry table");
      }
      context.upload(UNITS.entryTable, state.entryTable, gl.RGBA32I, TABLE_WIDTH, rows, gl.RGBA_INTEGER, gl.INT, entries);
    } else {
      for (const name of ["side", "center", "evenU", "evenV", "oddU", "oddV"]) {
        gl.uniform1iv(uniforms[name], tables[name]);
      }
    }
    gl.uniform1i(uniforms.oddLineGain, tables.oddLineGain);
    gl.uniform1i(uniforms.uOnlyDelayLine, settings.uOnlyDelayLine ? 1 : 0);
    context.upload(UNITS.pictureCurve, state.curves.picture, gl.R8UI, 768, 1, gl.RED_INTEGER, gl.UNSIGNED_BYTE, tables.picture);
    context.upload(UNITS.betweenCurve, state.curves.between, gl.R8UI, 1536, 1, gl.RED_INTEGER, gl.UNSIGNED_BYTE, tables.between);
    state.tablesKey = key;
    state.tablesPicture = picture;
  }
  function setTaps(state, presentation, key) {
    if (state.tapsKey === key) {
      return;
    }
    const { columns, rows, columnTaps, rowTaps } = presentation;
    if (columnTaps) {
      const { taps: taps2 } = state;
      context.upload(UNITS.columnIndices, taps2.columnIndices, gl.RGBA32I, columns.count, 1, gl.RGBA_INTEGER, gl.INT, columnTaps.index);
      context.upload(UNITS.columnWeights, taps2.columnWeights, gl.RGBA32F, columns.count, 1, gl.RGBA, gl.FLOAT, columnTaps.weight);
      context.upload(UNITS.rowIndices, taps2.rowIndices, gl.RGBA32I, rows.count, 1, gl.RGBA_INTEGER, gl.INT, rowTaps.index);
      context.upload(UNITS.rowWeights, taps2.rowWeights, gl.RGBA32F, rows.count, 1, gl.RGBA, gl.FLOAT, rowTaps.weight);
    }
    state.tapsKey = key;
  }
  function bindTextures(state) {
    const bound = [
      [UNITS.channels, state.channelRows.handle],
      [UNITS.pictureCurve, state.curves.picture],
      [UNITS.betweenCurve, state.curves.between],
      [UNITS.frame, state.frameTexture.handle],
      [UNITS.columnIndices, state.taps.columnIndices],
      [UNITS.columnWeights, state.taps.columnWeights],
      [UNITS.rowIndices, state.taps.rowIndices],
      [UNITS.rowWeights, state.taps.rowWeights],
      [UNITS.unitValues, state.unitValues],
      [UNITS.entryTable, state.entryTable]
    ];
    for (const [unit, handle] of bound) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, handle);
    }
    state.boundImage = null;
  }
  function pass(state, step, framebuffer, width, height) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.viewport(0, 0, width, height);
    gl.useProgram(state[step].program);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function render(image, settings, presentation, scale, aspectMode, deviceScale, pixelAspect) {
    if (resources?.generation !== context.generation) {
      resources = createResources();
    }
    const state = resources;
    const { width, height } = image;
    const frameWidth = 2 * width;
    const sizes = [width, height, frameWidth, 2 * height, presentation.width, presentation.height];
    if (sizes.some((size) => size > state.limit) || Math.max(presentation.columns.count, presentation.rows.count) > state.limit) {
      return false;
    }
    if (!context.fit(presentation.width, presentation.height)) {
      return false;
    }
    bindTextures(state);
    bindImage(state, image);
    setTables(state, settings, image);
    setTaps(state, presentation, JSON.stringify([width, height, scale, aspectMode, deviceScale, pixelAspect]));
    state.channelRows.resize(frameWidth, height + 1);
    gl.useProgram(state.channels.program);
    const { uniforms } = state.channels;
    gl.uniform1i(uniforms.width, width);
    gl.uniform1i(uniforms.height, height);
    gl.uniform1i(uniforms.firstRasterLine, firstRasterLine(width, height));
    pass(state, "channels", state.channelRows.framebuffer, frameWidth, height + 1);
    state.frameTexture.resize(frameWidth, 2 * height);
    pass(state, "frame", state.frameTexture.framebuffer, frameWidth, 2 * height);
    gl.useProgram(state.present.program);
    const present = state.present.uniforms;
    gl.uniform1i(present.outputHeight, presentation.height);
    gl.uniform1i(present.unfiltered, isUnfiltered(scale, aspectMode, deviceScale) ? 1 : 0);
    gl.uniform2i(present.firstPixel, presentation.columns.first, presentation.rows.first);
    gl.uniform2i(
      present.pixelCount,
      presentation.columnTaps ? presentation.columns.count : 0,
      presentation.rowTaps ? presentation.rows.count : 0
    );
    pass(state, "present", null, presentation.width, presentation.height);
    return !gl.isContextLost();
  }
  function attempt(operation) {
    if (failed || !context.usable) {
      return null;
    }
    try {
      return operation();
    } catch (error) {
      if (error instanceof WebGLUnavailable) {
        resources = null;
        failed = true;
        return null;
      }
      throw error;
    }
  }
  return {
    get usable() {
      return !failed && context.usable;
    },
    // Draws the presented frame into a 2D context at its origin. Returns false, having drawn nothing, when WebGL
    // cannot draw it, so the caller draws it on the CPU.
    draw(target, image, settings, presentation, scale, aspectMode, deviceScale, pixelAspect) {
      return attempt(() => {
        if (!render(image, settings, presentation, scale, aspectMode, deviceScale, pixelAspect)) {
          return false;
        }
        context.copy(target, presentation.width, presentation.height);
        return true;
      }) ?? false;
    },
    // The presented frame's RGBA bytes, top row first, for the check below.
    read(image, settings, presentation, scale, aspectMode, deviceScale, pixelAspect) {
      return attempt(
        () => render(image, settings, presentation, scale, aspectMode, deviceScale, pixelAspect) ? context.read(presentation.width, presentation.height) : null
      );
    }
  };
}
function checkImages() {
  const width = 48;
  const height = 26;
  const indices = new Uint8Array(width * height);
  const rgba = new Uint8Array(width * height * 4);
  for (let i = 0; i < indices.length; i++) {
    indices[i] = i * 7 + Math.floor(i / width) * 5 & 15;
    rgba.set([i * 37 & 255, i * 11 + 64 & 255, i * 5 + Math.floor(i / width) * 29 & 255, 255], i * 4);
  }
  return [
    { width, height, indices },
    { width, height, rgba }
  ];
}
function passesCheck(renderer3) {
  return checkResults(renderer3).every((result) => result.differences === 0);
}
function checkResults(renderer3) {
  const settings = {
    brightness: 1100,
    contrast: 1300,
    saturation: 1400,
    tint: 1080,
    gamma: 1100,
    blur: 600,
    scanlineShade: 700,
    oddLineOffset: 900,
    oddLinePhase: 1250,
    uOnlyDelayLine: false,
    model: "6569R1"
  };
  const results = [];
  for (const image of checkImages()) {
    const frame = renderVICEFrame(image, settings);
    for (const [scale, aspectMode, deviceScale, pixelAspect] of [
      [3, "true", 1, PAL_PIXEL_ASPECT],
      [2, "true", 2, PAL_PIXEL_ASPECT],
      [2, "off", 1, 1],
      [3, "true", 1, Math.fround(8 / 7)]
    ]) {
      const expected = presentVICEFrame(frame, scale, aspectMode, deviceScale, pixelAspect);
      const presentation = presentationTaps(frame, scale, aspectMode, deviceScale, pixelAspect);
      const actual = renderer3.read(image, settings, presentation, scale, aspectMode, deviceScale, pixelAspect);
      let differences = actual?.length === expected.rgba.length ? 0 : Infinity;
      let largest = 0;
      let first = null;
      for (let i = 0; actual && differences !== Infinity && i < actual.length; i++) {
        const difference = Math.abs(actual[i] - expected.rgba[i]);
        if (difference) {
          differences += 1;
          largest = Math.max(largest, difference);
          first ??= { index: i, actual: actual[i], expected: expected.rgba[i] };
        }
      }
      const picture = image.rgba ? "rgb" : "c64";
      results.push({ picture, scale, aspectMode, deviceScale, pixelAspect, differences, largest, first });
    }
  }
  return results;
}
var pageRenderer;
var checked;
function renderer() {
  if (pageRenderer === void 0) {
    const context = sharedWebGLContext();
    pageRenderer = context ? createRenderer(context) : null;
  }
  return pageRenderer;
}
function viceWebGL() {
  if (checked === void 0) {
    checked = false;
    try {
      const page = renderer();
      checked = Boolean(page && passesCheck(page));
    } catch {
      checked = false;
    }
  }
  return checked && pageRenderer?.usable ? pageRenderer : null;
}
function renderVICEWebGLDisplay(image, { settings, scale, aspectMode, deviceScale, pixelAspect = PAL_PIXEL_ASPECT }) {
  const renderer3 = viceWebGL();
  if (!renderer3) {
    return null;
  }
  const texture = { width: 2 * image.width, height: 2 * image.height };
  const presentation = presentationTaps(texture, scale, aspectMode, deviceScale, pixelAspect);
  const points = windowSize(texture.width, texture.height, scale, aspectMode, pixelAspect);
  let frame = null;
  let pointPixels = null;
  let devicePixels = null;
  const crtFrame = () => frame ??= renderVICEFrame(image, settings);
  return {
    width: points.width,
    height: points.height,
    get rgba() {
      pointPixels ??= presentVICEFrame(crtFrame(), scale, aspectMode, 1, pixelAspect);
      return pointPixels.rgba;
    },
    device: {
      width: presentation.width,
      height: presentation.height,
      // Draws into a context whose canvas has the device size. Returns whether WebGL drew it.
      draw(context) {
        if (renderer3.draw(context, image, settings, presentation, scale, aspectMode, deviceScale, pixelAspect)) {
          return true;
        }
        devicePixels ??= presentVICEFrame(crtFrame(), scale, aspectMode, deviceScale, pixelAspect);
        const pixels = context.createImageData(presentation.width, presentation.height);
        pixels.data.set(devicePixels.rgba);
        context.putImageData(pixels, 0, 0);
        return false;
      }
    }
  };
}

// src/internal/vice/renderer.js
function renderVICEAcceleratedDisplay(image, { settings, chipRevision, output, aspectCorrection, deviceScale, pixelAspect = PAL_PIXEL_ASPECT }) {
  const { scale, aspectMode } = outputGeometry(output, image, aspectCorrection, pixelAspect);
  return renderVICEWebGLDisplay(image, {
    settings: viceResourceSettings(settings, chipRevision),
    scale,
    aspectMode,
    deviceScale,
    pixelAspect
  });
}
function renderVICEDisplay(image, { settings, chipRevision, output, aspectCorrection, deviceScale, pixelAspect = PAL_PIXEL_ASPECT }) {
  const geometry2 = outputGeometry(output, image, aspectCorrection, pixelAspect);
  const { scale, aspectMode } = geometry2;
  const frame = renderVICEFrame(image, viceResourceSettings(settings, chipRevision));
  if (deviceScale === 1) {
    return presentVICEFrame(frame, scale, aspectMode, 1, pixelAspect);
  }
  const device = presentVICEFrame(frame, scale, aspectMode, deviceScale, pixelAspect);
  let points = null;
  return {
    width: geometry2.width,
    height: geometry2.height,
    device,
    get rgba() {
      points ??= presentVICEFrame(frame, scale, aspectMode, 1, pixelAspect);
      return points.rgba;
    }
  };
}

// src/internal/vice/palette.js
var f4 = Math.fround;
var F2 = (decimal) => Math.fround(Number(decimal));
function createVICEPalette(settings) {
  const saturation = f4(settings.saturation / 1e3);
  const tint = f4(f4(settings.tint / f4(2e3 / 50)) - 25);
  const curve = toneCurve(settings);
  const channel = (value) => {
    const linear = Math.min(Math.max(truncated(f4(value + 0.5)), 0), 255);
    return Math.min(truncated(f4(curve.g(linear) + 0.5)), 255);
  };
  return evenLineColors(settings.model).map((color) => {
    const cb = f4(color.p * saturation);
    const cr = f4(f4(color.q + tint) * saturation);
    const r = f4(color.y + f4(F2("1.402") * cr));
    const g = f4(f4(color.y - f4(F2("0.344136") * cb)) - f4(F2("0.714136") * cr));
    const b = f4(color.y + f4(F2("1.772") * cb));
    return Uint8ClampedArray.of(channel(r), channel(g), channel(b));
  });
}

// src/internal/import/known-palette-data.js
var KNOWN_PALETTE_DATA = Object.freeze([
  Object.freeze({
    id: "vice-default",
    entries: Object.freeze([
      Object.freeze([0, 0]),
      Object.freeze([16777215, 1]),
      Object.freeze([11484248, 2]),
      Object.freeze([8319958, 3]),
      Object.freeze([11157749, 4]),
      Object.freeze([6477106, 5]),
      Object.freeze([2899436, 6]),
      Object.freeze([16777030, 7]),
      Object.freeze([12018462, 8]),
      Object.freeze([7820032, 9]),
      Object.freeze([15629205, 10]),
      Object.freeze([6447714, 11]),
      Object.freeze([9737364, 12]),
      Object.freeze([12058502, 13]),
      Object.freeze([7570943, 14]),
      Object.freeze([13487565, 15])
    ])
  }),
  Object.freeze({
    id: "hawkeye",
    entries: Object.freeze([
      Object.freeze([13013554, 8]),
      Object.freeze([16777083, 7]),
      Object.freeze([16777215, 1]),
      Object.freeze([12282449, 2]),
      Object.freeze([0, 0]),
      Object.freeze([8487297, 11]),
      Object.freeze([14417822, 13]),
      Object.freeze([11974326, 12]),
      Object.freeze([14737632, 15]),
      Object.freeze([11640575, 14]),
      Object.freeze([11138047, 3]),
      Object.freeze([9271552, 9]),
      Object.freeze([16100246, 10]),
      Object.freeze([6902773, 6]),
      Object.freeze([10020177, 5]),
      Object.freeze([12545787, 4])
    ])
  }),
  Object.freeze({
    id: "iron-lord",
    entries: Object.freeze([
      Object.freeze([12057535, 13]),
      Object.freeze([16513931, 7]),
      Object.freeze([15722983, 15]),
      Object.freeze([15696799, 10]),
      Object.freeze([14195803, 8]),
      Object.freeze([16579068, 1]),
      Object.freeze([8344327, 9]),
      Object.freeze([5723987, 11]),
      Object.freeze([1645849, 0]),
      Object.freeze([10725287, 12]),
      Object.freeze([9648716, 2]),
      Object.freeze([5194968, 6]),
      Object.freeze([13794797, 4]),
      Object.freeze([10721279, 14]),
      Object.freeze([11991802, 3]),
      Object.freeze([6999919, 5])
    ])
  }),
  Object.freeze({
    id: "armalyte",
    entries: Object.freeze([
      Object.freeze([1645849, 0]),
      Object.freeze([10725287, 12]),
      Object.freeze([15727079, 15]),
      Object.freeze([5723987, 11]),
      Object.freeze([5194968, 6]),
      Object.freeze([8344327, 9]),
      Object.freeze([10721279, 14]),
      Object.freeze([15696799, 10]),
      Object.freeze([11991802, 3]),
      Object.freeze([16579068, 1]),
      Object.freeze([14195803, 8]),
      Object.freeze([16513931, 7]),
      Object.freeze([9648716, 2]),
      Object.freeze([6999919, 5]),
      Object.freeze([12057535, 13])
    ])
  }),
  Object.freeze({
    id: "c64gfx",
    entries: Object.freeze([
      Object.freeze([0, 0]),
      Object.freeze([3421059, 6]),
      Object.freeze([5131854, 11]),
      Object.freeze([5389824, 9]),
      Object.freeze([6068316, 5]),
      Object.freeze([7171260, 14]),
      Object.freeze([7683389, 2]),
      Object.freeze([7763574, 12]),
      Object.freeze([8107188, 3]),
      Object.freeze([8148271, 8]),
      Object.freeze([8209544, 4]),
      Object.freeze([10476447, 13]),
      Object.freeze([10724259, 15]),
      Object.freeze([10973039, 10]),
      Object.freeze([13356156, 7]),
      Object.freeze([16777215, 1])
    ])
  }),
  Object.freeze({
    id: "pepto-default",
    entries: Object.freeze([
      Object.freeze([0, 0]),
      Object.freeze([16777215, 1]),
      Object.freeze([8467256, 2]),
      Object.freeze([7720648, 3]),
      Object.freeze([9321623, 4]),
      Object.freeze([5680205, 5]),
      Object.freeze([3026075, 6]),
      Object.freeze([15593841, 7]),
      Object.freeze([9326633, 8]),
      Object.freeze([5584896, 9]),
      Object.freeze([12872817, 10]),
      Object.freeze([4868682, 11]),
      Object.freeze([8092539, 12]),
      Object.freeze([11141023, 13]),
      Object.freeze([7368171, 14]),
      Object.freeze([11711154, 15])
    ])
  }),
  Object.freeze({
    id: "source-56f2",
    entries: Object.freeze([
      Object.freeze([0, 0]),
      Object.freeze([16777215, 1]),
      Object.freeze([12282449, 2]),
      Object.freeze([11138047, 3]),
      Object.freeze([13463508, 4]),
      Object.freeze([9037185, 5]),
      Object.freeze([6902773, 6]),
      Object.freeze([16777083, 7]),
      Object.freeze([13013554, 8]),
      Object.freeze([9271552, 9]),
      Object.freeze([16100246, 10]),
      Object.freeze([8487297, 11]),
      Object.freeze([11974326, 12]),
      Object.freeze([13500358, 13]),
      Object.freeze([11640575, 14]),
      Object.freeze([14737632, 15])
    ])
  }),
  Object.freeze({
    id: "source-249805",
    entries: Object.freeze([
      Object.freeze([0, 0]),
      Object.freeze([9689580, 3]),
      Object.freeze([10771396, 4]),
      Object.freeze([5783995, 6]),
      Object.freeze([15400328, 7]),
      Object.freeze([10442049, 8]),
      Object.freeze([10132122, 12])
    ])
  }),
  Object.freeze({
    id: "aseprite",
    entries: Object.freeze([
      Object.freeze([0, 0]),
      Object.freeze([16777215, 1]),
      Object.freeze([8535605, 2]),
      Object.freeze([7582908, 3]),
      Object.freeze([8669074, 4]),
      Object.freeze([6528339, 5]),
      Object.freeze([3946120, 6]),
      Object.freeze([12766333, 7]),
      Object.freeze([8803889, 8]),
      Object.freeze([5587472, 9]),
      Object.freeze([11627876, 10]),
      Object.freeze([5263440, 11]),
      Object.freeze([7895160, 12]),
      Object.freeze([10607762, 13]),
      Object.freeze([7630271, 14]),
      Object.freeze([10461087, 15])
    ])
  })
]);

// src/internal/import/math.js
function rgbToLab({ r, g, b }) {
  const linear = (c) => {
    const n = c / 255;
    return n <= 0.04045 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
  };
  const rl = linear(r), gl = linear(g), bl = linear(b);
  const x = rl * 0.4124564 + gl * 0.3575761 + bl * 0.1804375;
  const y = rl * 0.2126729 + gl * 0.7151522 + bl * 0.072175;
  const z = rl * 0.0193339 + gl * 0.119192 + bl * 0.9503041;
  const f8 = (v) => v > 8856e-6 ? Math.pow(v, 1 / 3) : 7.787 * v + 16 / 116;
  const fx = f8(x / 0.95047), fy = f8(y), fz = f8(z / 1.08883);
  return { L: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) };
}
function ciede2000(lab1, lab2) {
  const c1 = Math.sqrt(lab1.a * lab1.a + lab1.b * lab1.b), c2 = Math.sqrt(lab2.a * lab2.a + lab2.b * lab2.b);
  const cBar = (c1 + c2) / 2;
  const g = 0.5 * (1 - Math.sqrt(Math.pow(cBar, 7) / (Math.pow(cBar, 7) + Math.pow(25, 7))));
  const a1 = lab1.a * (1 + g), a2 = lab2.a * (1 + g);
  const cp1 = Math.sqrt(a1 * a1 + lab1.b * lab1.b), cp2 = Math.sqrt(a2 * a2 + lab2.b * lab2.b);
  const hue = (a, b) => {
    if (a === 0 && b === 0) {
      return 0;
    }
    let h = Math.atan2(b, a) * 180 / Math.PI;
    if (h < 0) {
      h += 360;
    }
    return h;
  };
  const h1 = hue(a1, lab1.b), h2 = hue(a2, lab2.b);
  const dl = lab2.L - lab1.L, dc = cp2 - cp1;
  let dhComponent;
  if (cp1 * cp2 === 0) {
    dhComponent = 0;
  } else if (Math.abs(h2 - h1) <= 180) {
    dhComponent = h2 - h1;
  } else if (h2 - h1 > 180) {
    dhComponent = h2 - h1 - 360;
  } else {
    dhComponent = h2 - h1 + 360;
  }
  const dh = 2 * Math.sqrt(cp1 * cp2) * Math.sin(dhComponent * Math.PI / 360);
  const lBar = (lab1.L + lab2.L) / 2, cBarPrime = (cp1 + cp2) / 2;
  let hBar;
  if (cp1 * cp2 === 0) {
    hBar = h1 + h2;
  } else if (Math.abs(h1 - h2) <= 180) {
    hBar = (h1 + h2) / 2;
  } else if (h1 + h2 < 360) {
    hBar = (h1 + h2 + 360) / 2;
  } else {
    hBar = (h1 + h2 - 360) / 2;
  }
  const t = 1 - 0.17 * Math.cos((hBar - 30) * Math.PI / 180) + 0.24 * Math.cos(2 * hBar * Math.PI / 180) + 0.32 * Math.cos((3 * hBar + 6) * Math.PI / 180) - 0.2 * Math.cos((4 * hBar - 63) * Math.PI / 180);
  const theta = 30 * Math.exp(-Math.pow((hBar - 275) / 25, 2));
  const rc = 2 * Math.sqrt(Math.pow(cBarPrime, 7) / (Math.pow(cBarPrime, 7) + Math.pow(25, 7)));
  const lSquared = (lBar - 50) * (lBar - 50);
  const sl = 1 + 0.015 * lSquared / Math.sqrt(20 + lSquared), sc = 1 + 0.045 * cBarPrime, sh = 1 + 0.015 * cBarPrime * t;
  const rt = -Math.sin(2 * theta * Math.PI / 180) * rc;
  const dL = dl / sl, dC = dc / sc, dH = dh / sh;
  return Math.sqrt(dL * dL + dC * dC + dH * dH + rt * dC * dH);
}
function hungarianAssignment(costs) {
  const rowCount = costs.length;
  if (rowCount === 0) {
    return [];
  }
  const columnCount = costs[0].length;
  if (columnCount < rowCount) {
    throw new RangeError("assignment requires at least as many columns as rows");
  }
  const rowPotential = new Float64Array(rowCount + 1), columnPotential = new Float64Array(columnCount + 1), assignedRow = new Int32Array(columnCount + 1), previousColumn = new Int32Array(columnCount + 1);
  for (let row = 1; row <= rowCount; row++) {
    assignedRow[0] = row;
    let currentColumn = 0;
    const minimumCost = new Float64Array(columnCount + 1).fill(Number.MAX_VALUE), visitedColumns = new Uint8Array(columnCount + 1);
    do {
      visitedColumns[currentColumn] = 1;
      const currentRow = assignedRow[currentColumn];
      let delta = Number.MAX_VALUE, nextColumn = 0;
      for (let column = 1; column <= columnCount; column++) {
        if (visitedColumns[column]) {
          continue;
        }
        const cost = costs[currentRow - 1][column - 1] - rowPotential[currentRow] - columnPotential[column];
        if (cost < minimumCost[column]) {
          minimumCost[column] = cost;
          previousColumn[column] = currentColumn;
        }
        if (minimumCost[column] < delta) {
          delta = minimumCost[column];
          nextColumn = column;
        }
      }
      for (let column = 0; column <= columnCount; column++) {
        if (visitedColumns[column]) {
          rowPotential[assignedRow[column]] += delta;
          columnPotential[column] -= delta;
        } else {
          minimumCost[column] -= delta;
        }
      }
      currentColumn = nextColumn;
    } while (assignedRow[currentColumn] !== 0);
    do {
      const nextColumn = previousColumn[currentColumn];
      assignedRow[currentColumn] = assignedRow[nextColumn];
      currentColumn = nextColumn;
    } while (currentColumn !== 0);
  }
  const result = new Array(rowCount).fill(0);
  for (let column = 1; column <= columnCount; column++) {
    if (assignedRow[column] > 0 && assignedRow[column] <= rowCount) {
      result[assignedRow[column] - 1] = column - 1;
    }
  }
  return result;
}

// src/internal/import/known-palettes.js
function recognizeKnownPalette(colors, available, palettes = KNOWN_PALETTE_DATA) {
  return matchKnownPalette(colors, available, palettes)?.targets ?? null;
}
function matchKnownPalette(colors, available, palettes = KNOWN_PALETTE_DATA) {
  if (colors.length === 0) {
    return null;
  }
  const ids = [];
  let agreed = null;
  for (const palette of palettes) {
    const lookup = new Map(palette.entries);
    const ambiguous = new Set(palette.ambiguousColors ?? []);
    if (!colors.every((color) => lookup.has(colorKey(color)) || ambiguous.has(colorKey(color)))) {
      continue;
    }
    if (colors.some((color) => ambiguous.has(colorKey(color)))) {
      return null;
    }
    const targets = colors.map((color) => lookup.get(colorKey(color)));
    if (targets.some((target) => target === void 0)) {
      continue;
    }
    if (new Set(targets).size !== targets.length) {
      return null;
    }
    if (agreed && targets.some((target, index) => target !== agreed[index])) {
      return null;
    }
    agreed = targets;
    ids.push(palette.id);
    ids.push(...palette.aliases ?? []);
  }
  if (!agreed) {
    return null;
  }
  const permitted = new Set(available);
  return agreed.every((target) => permitted.has(target)) ? { targets: agreed, paletteIDs: ids.sort() } : null;
}
function associateDeclaredColors(colors, palette) {
  const unique = [...new Map(palette.map((color) => [colorKey(color), color])).values()];
  const selected = [], used = /* @__PURE__ */ new Set();
  for (const color of colors) {
    let nearest = null, minimum2 = Infinity, tied = false;
    for (const entry of unique) {
      const distance = (color.r - entry.r) ** 2 + (color.g - entry.g) ** 2 + (color.b - entry.b) ** 2;
      if (distance < minimum2) {
        nearest = entry;
        minimum2 = distance;
        tied = false;
      } else if (distance === minimum2) {
        tied = true;
      }
    }
    if (!nearest || minimum2 > 48 || tied || used.has(colorKey(nearest))) {
      return null;
    }
    selected.push(nearest);
    used.add(colorKey(nearest));
  }
  return selected;
}
function matchDeclaredPalette(colors, metadata) {
  if (!metadata?.isIndexed || !metadata.palette) {
    return null;
  }
  const declared = associateDeclaredColors(colors, metadata.palette);
  return declared ? matchKnownPalette(
    declared,
    Array.from({ length: 16 }, (_, i) => i)
  ) : null;
}

// src/internal/import/png-metadata.js
var metadataBrands = /* @__PURE__ */ new WeakSet();
function isPNGMetadata(value) {
  return metadataBrands.has(value);
}
function inspectPNGHeader(input) {
  const b = byteArray(input, "pngMetadata"), signature = [137, 80, 78, 71, 13, 10, 26, 10];
  if (b.length < 8 || !signature.every((v, i) => b[i] === v)) {
    fail("pngMetadata", "invalidSignature");
  }
  if (b.length < 33) {
    fail("pngMetadata", "truncatedChunk");
  }
  const integer2 = (i) => b[i] * 16777216 + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3];
  if (String.fromCharCode(...b.subarray(12, 16)) !== "IHDR") {
    fail("pngMetadata", "invalidChunkOrder", { chunk: String.fromCharCode(...b.subarray(12, 16)) });
  }
  if (integer2(8) !== 13) {
    fail("pngMetadata", "invalidHeader");
  }
  let crc = 4294967295;
  for (let i = 12; i < 29; i++) {
    crc ^= b[i];
    for (let n = 0; n < 8; n++) {
      crc = crc & 1 ? 3988292384 ^ crc >>> 1 : crc >>> 1;
    }
  }
  if ((crc ^ 4294967295) >>> 0 !== integer2(29)) {
    fail("pngMetadata", "invalidChunkChecksum", { chunk: "IHDR" });
  }
  return headerFields(b, 16);
}
function headerFields(bytes, start) {
  const integer2 = (i) => bytes[i] * 16777216 + (bytes[i + 1] << 16) + (bytes[i + 2] << 8) + bytes[i + 3];
  const width = integer2(start), height = integer2(start + 4), bitDepth = bytes[start + 8], colorType = bytes[start + 9];
  const depths = { 0: [1, 2, 4, 8, 16], 2: [8, 16], 3: [1, 2, 4, 8], 4: [8, 16], 6: [8, 16] };
  if (!width || !height || width > 2147483647 || height > 2147483647 || !depths[colorType]?.includes(bitDepth) || bytes[start + 10] !== 0 || bytes[start + 11] !== 0 || bytes[start + 12] > 1) {
    fail("pngMetadata", "invalidHeader");
  }
  return { width, height, bitDepth, colorType, interlaceMethod: bytes[start + 12] };
}
function readPNGMetadata(input) {
  const bytes = byteArray(input, "pngMetadata"), signature = [137, 80, 78, 71, 13, 10, 26, 10];
  const error = (code, chunk) => fail("pngMetadata", code, chunk === void 0 ? {} : { chunk });
  if (bytes.length < 8 || !signature.every((byte2, i) => bytes[i] === byte2)) {
    error("invalidSignature");
  }
  const uint32 = (i) => bytes[i] * 16777216 + (bytes[i + 1] << 16) + (bytes[i + 2] << 8) + bytes[i + 3];
  const crc32 = (start, end) => {
    let crc = 4294967295;
    for (let i = start; i < end; i++) {
      crc ^= bytes[i];
      for (let bit = 0; bit < 8; bit++) {
        crc = crc & 1 ? 3988292384 ^ crc >>> 1 : crc >>> 1;
      }
    }
    return (crc ^ 4294967295) >>> 0;
  };
  let offset = 8, header = null, palette = null, transparency = null, sawImageData = false;
  while (offset < bytes.length) {
    if (bytes.length - offset < 12) {
      error("truncatedChunk");
    }
    const length = uint32(offset), start = offset + 8, end = start + length;
    if (length > 2147483647 || length > bytes.length - offset - 12) {
      error("truncatedChunk");
    }
    const typeBytes = Array.from(bytes.subarray(offset + 4, start));
    if (!typeBytes.every((v) => v >= 65 && v <= 90 || v >= 97 && v <= 122) || typeBytes[2] & 32) {
      error("invalidChunkType");
    }
    const type = String.fromCharCode(...typeBytes);
    if (!header && type !== "IHDR") {
      error("invalidChunkOrder", type);
    }
    if (type === "IHDR" && length !== 13) {
      error("invalidHeader");
    }
    if (type === "PLTE" && (length === 0 || length > 768 || length % 3)) {
      error("invalidPalette");
    }
    if (type === "tRNS" && (length === 0 || length > 256)) {
      error("invalidTransparency");
    }
    if (type === "IEND" && length !== 0) {
      error("invalidChunkOrder", type);
    }
    if (["IHDR", "PLTE", "tRNS", "IEND"].includes(type) && crc32(offset + 4, end) !== uint32(end)) {
      error("invalidChunkChecksum", type);
    }
    if (type === "IHDR") {
      if (header || offset !== 8) {
        error("invalidChunkOrder", type);
      }
      header = headerFields(bytes, start);
    } else if (type === "PLTE") {
      if (sawImageData || palette || transparency) {
        error("invalidChunkOrder", type);
      }
      if ([0, 4].includes(header.colorType) || header.colorType === 3 && length / 3 > 2 ** header.bitDepth) {
        error("invalidPalette");
      }
      palette = [];
      for (let i = start; i < end; i += 3) {
        palette.push(Object.freeze({ r: bytes[i], g: bytes[i + 1], b: bytes[i + 2] }));
      }
    } else if (type === "tRNS") {
      if (sawImageData || transparency) {
        error("invalidChunkOrder", type);
      }
      if (header.colorType === 3) {
        if (!palette || length > palette.length) {
          error("invalidTransparency");
        }
      } else if (header.colorType === 0) {
        if (length !== 2) {
          error("invalidTransparency");
        }
      } else if (header.colorType === 2) {
        if (length !== 6) {
          error("invalidTransparency");
        }
      } else {
        error("invalidTransparency");
      }
      transparency = Array.from(bytes.subarray(start, end));
    } else if (type === "IDAT") {
      if (header.colorType === 3 && !palette) {
        error("invalidPalette");
      }
      sawImageData = true;
    } else if (type === "IEND") {
      if (!sawImageData) {
        error("missingImageData");
      }
      const isIndexed = header.colorType === 3;
      const alpha = isIndexed ? [
        ...transparency ?? [],
        ...new Array(palette.length - (transparency?.length ?? 0)).fill(255)
      ] : null;
      let layout = null;
      if (isIndexed && [16, 17].includes(palette.length) && CANONICAL_PALETTE.every((v, i) => colorKey(v) === colorKey(palette[i]))) {
        if (palette.length === 16) {
          layout = "sixteenColors";
        } else if (transparency?.length === 17 && transparency.slice(0, 16).every((v) => v === 255) && transparency[16] === 0) {
          layout = "sixteenColorsAndTransparency";
        }
      }
      const result = Object.freeze({
        ...header,
        palette: palette && Object.freeze(palette),
        transparencyBytes: transparency && Object.freeze(transparency),
        isIndexed,
        paletteEntryCount: palette?.length ?? null,
        indexedPaletteAlpha: alpha && Object.freeze(alpha),
        hasPartialPaletteTransparency: alpha?.some((v) => v !== 0 && v !== 255) ?? false,
        canonicalPaletteLayout: layout,
        declaresCanonicalC64Palette: layout !== null
      });
      metadataBrands.add(result);
      return result;
    } else if (!(typeBytes[0] & 32)) {
      error("unsupportedCriticalChunk", type);
    }
    offset = end + 4;
  }
  error("missingEnd");
}

// src/internal/import.js
var decodedStorage = /* @__PURE__ */ new WeakMap();
var preparedStorage = /* @__PURE__ */ new WeakMap();
var acceptedStorage = /* @__PURE__ */ new WeakMap();
var mappingStorage = /* @__PURE__ */ new WeakMap();
var relatedStorage = /* @__PURE__ */ new WeakMap();
var immutableColors = (colors) => Object.freeze(colors.map(ownColor));
var immutableMappings = (mappings) => Object.freeze(
  mappings.map(
    (m) => Object.freeze({ sourceColor: ownColor(m.sourceColor), targetIndex: m.targetIndex })
  )
);
var canonicalLookup = new Map(CANONICAL_PALETTE.map((c, i) => [colorKey(c), i]));
var peptoPalette = KNOWN_PALETTE_DATA.find((p) => p.id === "pepto-default").entries;
var perceptualReferenceLabs = [
  [...peptoPalette].sort((a, b) => a[1] - b[1]).map(([rgb]) => rgbToLab({ r: rgb >> 16, g: rgb >> 8 & 255, b: rgb & 255 })),
  CANONICAL_PALETTE.map((color) => rgbToLab(color))
];
var targetIndices = Array.from({ length: 16 }, (_, i) => i);
var DecodedRGBAImage = class {
  constructor(values) {
    decodedStorage.set(this, values);
    importValueKinds.set(this, "decoded");
    Object.freeze(this);
  }
  get width() {
    return decodedStorage.get(this).width;
  }
  get height() {
    return decodedStorage.get(this).height;
  }
  get rowBytes() {
    return this.width * 4;
  }
  get colorSpace() {
    return decodedStorage.get(this).colorSpace;
  }
  get alphaMode() {
    return decodedStorage.get(this).alphaMode;
  }
  get rgba() {
    return new Uint8Array(decodedStorage.get(this).rgba);
  }
};
function createDecodedRGBAImage({
  width,
  height,
  rgba,
  colorSpace = "sRGB",
  alphaMode = "straight"
}) {
  const count = validateDimensions(width, height), supplied = byteArray(rgba);
  if (count !== supplied.length) {
    fail("preparation", "invalidRGBACount", { expected: count, actual: supplied.length });
  }
  const bytes = new Uint8Array(supplied);
  if (count !== bytes.length) {
    fail("preparation", "invalidRGBACount", { expected: count, actual: bytes.length });
  }
  if (!["sRGB", "deviceRGB"].includes(colorSpace)) {
    fail("preparation", "invalidColorSpace");
  }
  if (!["straight", "premultiplied"].includes(alphaMode)) {
    fail("preparation", "invalidAlphaMode");
  }
  if (alphaMode === "premultiplied") {
    for (let offset = 0; offset < count; offset += 4) {
      if ([0, 1, 2].some((c) => bytes[offset + c] > bytes[offset + 3])) {
        fail("preparation", "invalidPremultipliedPixel", { offset });
      }
    }
  }
  return new DecodedRGBAImage({ width, height, rgba: bytes, colorSpace, alphaMode });
}
function asDecodedImage(image) {
  return decodedStorage.has(image) ? image : createDecodedRGBAImage(image);
}
function scanSourceColors(rgba, { stoppingAfter = Number.MAX_SAFE_INTEGER } = {}) {
  const bytes = byteArray(rgba, "mapping");
  if (bytes.length % 4) {
    fail("mapping", "invalidRGBACount", {
      expected: Math.floor(bytes.length / 4) * 4,
      actual: bytes.length
    });
  }
  if (!Number.isSafeInteger(stoppingAfter) || stoppingAfter < 0) {
    fail("mapping", "invalidScanLimit");
  }
  const seen = /* @__PURE__ */ new Set(), colors = [];
  for (let i = 0; i < bytes.length; i += 4) {
    const alpha = bytes[i + 3];
    if (alpha === 0) {
      continue;
    }
    if (alpha !== 255) {
      fail("mapping", "partiallyTransparentPixel", { alpha });
    }
    const color = { r: bytes[i], g: bytes[i + 1], b: bytes[i + 2] }, key = colorKey(color);
    if (!seen.has(key)) {
      seen.add(key);
      colors.push(ownColor(color));
      if (colors.length > stoppingAfter) {
        return Object.freeze({ colors: Object.freeze(colors), exceededLimit: true });
      }
    }
  }
  if (!colors.length) {
    fail("mapping", "noPixels");
  }
  return Object.freeze({ colors: Object.freeze(colors), exceededLimit: false });
}
function orderSourceColors(colors, metadata = null) {
  const unplaced = immutableColors(colors).slice(), ordered = [];
  if (!metadata?.isIndexed || !metadata.palette) {
    return Object.freeze(unplaced);
  }
  const distance = (a, b) => (a.r - b.r) ** 2 + (a.g - b.g) ** 2 + (a.b - b.b) ** 2;
  for (const entry of metadata.palette) {
    let nearest = -1, minimum2 = Number.MAX_VALUE;
    for (let i = 0; i < unplaced.length; i++) {
      const d = distance(unplaced[i], entry);
      if (d < minimum2) {
        minimum2 = d;
        nearest = i;
      }
    }
    if (nearest >= 0 && minimum2 <= 48) {
      ordered.push(unplaced.splice(nearest, 1)[0]);
    }
  }
  return Object.freeze([...ordered, ...unplaced]);
}
function proposeAvailableMappings(colors, available = targetIndices) {
  if (!colors.length) {
    return Object.freeze([]);
  }
  const known = recognizeKnownPalette(colors, available);
  if (known) {
    return immutableMappings(
      colors.map((sourceColor, i) => ({ sourceColor, targetIndex: known[i] }))
    );
  }
  const labs = colors.map((c) => rgbToLab(c));
  let best = null;
  for (const reference of perceptualReferenceLabs) {
    const costs = labs.map((lab) => available.map((index) => ciede2000(lab, reference[index])));
    const assignment = hungarianAssignment(costs);
    let cost = 0;
    for (let i = 0; i < costs.length; i += 1) cost += costs[i][assignment[i]];
    if (best === null || cost < best.cost) best = { cost, assignment };
  }
  return immutableMappings(
    colors.map((sourceColor, i) => ({ sourceColor, targetIndex: available[best.assignment[i]] }))
  );
}
var C64_COLOR_TOLERANCE = 22;
function largestProposedColorDistance(mappings) {
  let largest = 0;
  for (const { sourceColor, targetIndex } of mappings) {
    const lab = rgbToLab(sourceColor);
    largest = Math.max(largest, Math.min(...perceptualReferenceLabs.map((reference) => ciede2000(lab, reference[targetIndex]))));
  }
  return largest;
}
function hasC64Colors(prepared) {
  return prepared.sourcePaletteRecognition.isRecognized || largestProposedColorDistance(prepared.proposedMappings) <= C64_COLOR_TOLERANCE;
}
var PaletteMappingState = class {
  constructor(colors, mappings) {
    if (!colors.length) {
      fail("mapping", "noPixels");
    }
    if (colors.length > 16) {
      fail("mapping", "tooManyColors", { count: colors.length, maximum: 16 });
    }
    const seen = /* @__PURE__ */ new Set();
    for (const sourceColor of colors) {
      const key = colorKey(sourceColor);
      if (seen.has(key)) {
        fail("mapping", "duplicateSourceColor", { sourceColor });
      }
      seen.add(key);
    }
    const byColor = validateMappings(colors, mappings), targets = colors.map((c) => byColor.get(colorKey(c)));
    const unused = targetIndices.filter((i) => !targets.includes(i));
    mappingStorage.set(this, {
      colors,
      targets,
      unused,
      initialTargets: [...targets],
      initialUnused: [...unused]
    });
    importValueKinds.set(this, "mapping");
    Object.freeze(this);
  }
  get sourceColors() {
    return mappingStorage.get(this).colors;
  }
  get mappings() {
    const state = mappingStorage.get(this);
    return immutableMappings(
      state.colors.map((sourceColor, i) => ({ sourceColor, targetIndex: state.targets[i] }))
    );
  }
  get usedTargetIndices() {
    return Uint8Array.from(mappingStorage.get(this).targets).sort();
  }
  get unusedTargetIndices() {
    return Uint8Array.from(mappingStorage.get(this).unused);
  }
  get targetPaletteIndices() {
    const state = mappingStorage.get(this);
    return Uint8Array.from([...state.targets, ...state.unused]);
  }
  get targetPalette() {
    return Object.freeze(Array.from(this.targetPaletteIndices, (i) => CANONICAL_PALETTE[i]));
  }
  targetIndexFor(color) {
    const state = mappingStorage.get(this), i = state.colors.findIndex((c) => colorKey(c) === colorKey(ownColor(color)));
    return i < 0 ? null : state.targets[i];
  }
  sourceColorAssignedTo(target) {
    const state = mappingStorage.get(this), i = state.targets.indexOf(target);
    return i < 0 ? null : state.colors[i];
  }
  assign(color, target) {
    if (!Number.isInteger(target) || target < 0 || target > 15) {
      fail("mapping", "invalidTargetIndex", { targetIndex: target });
    }
    const state = mappingStorage.get(this), source = ownColor(color), i = state.colors.findIndex((c) => colorKey(c) === colorKey(source));
    if (i < 0) {
      fail("mapping", "missingSourceColor", { sourceColor: source });
    }
    if (state.targets[i] === target) {
      return;
    }
    const occupied = state.targets.indexOf(target);
    if (occupied >= 0) {
      [state.targets[i], state.targets[occupied]] = [state.targets[occupied], state.targets[i]];
    } else {
      const slot = state.unused.indexOf(target), released = state.targets[i];
      state.targets[i] = target;
      state.unused[slot] = released;
    }
  }
  swap(first, second) {
    const state = mappingStorage.get(this);
    const find = (color) => {
      const c = ownColor(color), i = state.colors.findIndex((v) => colorKey(v) === colorKey(c));
      if (i < 0) {
        fail("mapping", "missingSourceColor", { sourceColor: c });
      }
      return i;
    };
    const a = find(first), b = find(second);
    [state.targets[a], state.targets[b]] = [state.targets[b], state.targets[a]];
  }
  replaceMappings(mappings) {
    const state = mappingStorage.get(this), byColor = validateMappings(state.colors, mappings);
    const next = state.colors.map((c) => byColor.get(colorKey(c))), used = new Set(next);
    const unused = [
      ...state.unused.filter((i) => !used.has(i)),
      ...state.targets.filter((i) => !used.has(i))
    ];
    state.targets = next;
    state.unused = unused;
  }
  resetToInitialMappings() {
    const state = mappingStorage.get(this);
    state.targets = [...state.initialTargets];
    state.unused = [...state.initialUnused];
  }
};
function createPaletteMappingState({ sourceColors, mappings }) {
  return new PaletteMappingState(immutableColors(sourceColors), mappings);
}
var PreparedImageImport = class {
  constructor(values) {
    preparedStorage.set(this, values);
    importValueKinds.set(this, "prepared");
    Object.freeze(this);
  }
  get sourceImage() {
    return preparedStorage.get(this).sourceImage;
  }
  get pngMetadata() {
    return preparedStorage.get(this).metadata;
  }
  get sourceColors() {
    return preparedStorage.get(this).colors;
  }
  get sourceColorCount() {
    return this.sourceColors.length;
  }
  get status() {
    return preparedStorage.get(this).status;
  }
  get sourcePaletteRecognition() {
    return preparedStorage.get(this).recognition;
  }
  get proposedMappings() {
    return preparedStorage.get(this).mappings;
  }
  get transparentPixelMask() {
    return new Uint8Array(preparedStorage.get(this).mask);
  }
  get hasTransparency() {
    return preparedStorage.get(this).mask.includes(1);
  }
  get proposedTargetPalette() {
    return this.makeMappingState().targetPalette;
  }
  get canonicalImage() {
    return this.status === "alreadyCanonical" ? this.accept().indexedImage : null;
  }
  makeMappingState() {
    return new PaletteMappingState(this.sourceColors, this.proposedMappings);
  }
  accept(mapping = this.proposedMappings) {
    const supplied = mappingStorage.has(mapping) ? mapping.mappings : mapping;
    const state = preparedStorage.get(this), byColor = validateMappings(state.colors, supplied), raw = decodedStorage.get(state.sourceImage);
    const indices = new Uint8Array(raw.width * raw.height);
    for (let i = 0; i < indices.length; i++) {
      if (state.mask[i]) {
        continue;
      }
      const offset = i * 4, key = raw.rgba[offset] << 16 | raw.rgba[offset + 1] << 8 | raw.rgba[offset + 2];
      const target = byColor.get(key);
      if (target === void 0) {
        fail("mapping", "missingSourceColor", {
          sourceColor: ownColor({
            r: raw.rgba[offset],
            g: raw.rgba[offset + 1],
            b: raw.rgba[offset + 2]
          })
        });
      }
      indices[i] = target;
    }
    const mappings = immutableMappings(
      state.colors.map((sourceColor) => ({
        sourceColor,
        targetIndex: byColor.get(colorKey(sourceColor))
      }))
    );
    return new AcceptedImageImport({
      ...state,
      prepared: this,
      mappings,
      indices,
      usesProposedMapping: mappings.every(
        (m, i) => m.targetIndex === state.mappings[i].targetIndex
      )
    });
  }
};
var AcceptedImageImport = class {
  constructor(values) {
    acceptedStorage.set(this, values);
    importValueKinds.set(this, "accepted");
    Object.freeze(this);
  }
  get sourceImage() {
    return acceptedStorage.get(this).sourceImage;
  }
  get pngMetadata() {
    return acceptedStorage.get(this).metadata;
  }
  get sourceColors() {
    return acceptedStorage.get(this).colors;
  }
  get preparedImport() {
    return acceptedStorage.get(this).prepared;
  }
  get acceptedMappings() {
    return acceptedStorage.get(this).mappings;
  }
  get sourcePaletteRecognition() {
    return acceptedStorage.get(this).recognition;
  }
  get usesProposedMapping() {
    return acceptedStorage.get(this).usesProposedMapping;
  }
  get indexedImage() {
    const state = acceptedStorage.get(this);
    return Object.freeze({
      width: state.sourceImage.width,
      height: state.sourceImage.height,
      indices: new Uint8Array(state.indices)
    });
  }
  get transparentPixelMask() {
    return new Uint8Array(acceptedStorage.get(this).mask);
  }
  get hasTransparency() {
    return acceptedStorage.get(this).mask.includes(1);
  }
  get usedCanonicalIndices() {
    return Uint8Array.from(this.acceptedMappings.map((m) => m.targetIndex)).sort();
  }
  get unusedCanonicalIndices() {
    const used = new Set(this.usedCanonicalIndices);
    return Uint8Array.from(targetIndices.filter((i) => !used.has(i)));
  }
  canonicalPreview() {
    const state = acceptedStorage.get(this), rgba = new Uint8Array(state.indices.length * 4);
    for (let i = 0; i < state.indices.length; i++) {
      if (state.mask[i]) {
        continue;
      }
      const c = CANONICAL_PALETTE[state.indices[i]], offset = i * 4;
      rgba[offset] = c.r;
      rgba[offset + 1] = c.g;
      rgba[offset + 2] = c.b;
      rgba[offset + 3] = 255;
    }
    return createDecodedRGBAImage({
      width: state.sourceImage.width,
      height: state.sourceImage.height,
      rgba,
      colorSpace: "deviceRGB",
      alphaMode: "premultiplied"
    });
  }
};
function prepareImageImport(input, { metadata = null, diagnosticColorLimit = 256, limits = DEFAULT_IMPORT_LIMITS } = {}) {
  validateLimits(input.width, input.height, limits);
  if (!Number.isSafeInteger(diagnosticColorLimit) || diagnosticColorLimit < 16) {
    fail("preparation", "invalidDiagnosticColorLimit", { limit: diagnosticColorLimit });
  }
  const sourceImage = asDecodedImage(input), raw = decodedStorage.get(sourceImage);
  let scan;
  try {
    scan = scanSourceColors(raw.rgba, { stoppingAfter: diagnosticColorLimit });
  } catch (error) {
    if (error.code === "noPixels") {
      fail("preparation", "noVisiblePixels");
    }
    if (error.code === "partiallyTransparentPixel") {
      fail("preparation", error.code, error.details);
    }
    throw error;
  }
  if (scan.exceededLimit) {
    fail("preparation", "tooManyColors", {
      count: Object.freeze({ kind: "exceeds", value: diagnosticColorLimit }),
      maximum: 16
    });
  }
  if (scan.colors.length > 16) {
    fail("preparation", "tooManyColors", {
      count: Object.freeze({ kind: "exact", value: scan.colors.length }),
      maximum: 16
    });
  }
  if (metadata !== null && !isPNGMetadata(metadata)) {
    fail("preparation", "invalidPNGMetadata");
  }
  const ownedMetadata = metadata;
  const colors = orderSourceColors(scan.colors, ownedMetadata);
  const { recognition, mappings } = proposeImport(colors, ownedMetadata);
  return new PreparedImageImport({
    sourceImage,
    metadata: ownedMetadata,
    colors,
    mappings,
    mask: transparencyMask(raw),
    status: recognition.kind === "canonical" ? "alreadyCanonical" : "needsMapping",
    recognition
  });
}
function proposeImport(colors, metadata) {
  const canonical = colors.every((c) => canonicalLookup.has(colorKey(c)));
  const known = canonical ? null : matchDeclaredPalette(colors, metadata) ?? matchKnownPalette(colors, targetIndices);
  const recognition = Object.freeze({
    kind: canonical ? "canonical" : known ? "known" : "inferred",
    isRecognized: canonical || known !== null,
    paletteIDs: Object.freeze(known ? [...known.paletteIDs] : [])
  });
  const mappings = canonical ? immutableMappings(
    colors.map((sourceColor) => ({
      sourceColor,
      targetIndex: canonicalLookup.get(colorKey(sourceColor))
    }))
  ) : known ? immutableMappings(
    colors.map((sourceColor, i) => ({ sourceColor, targetIndex: known.targets[i] }))
  ) : proposeAvailableMappings(colors);
  return { recognition, mappings };
}
function transparencyMask(raw) {
  const mask = new Uint8Array(raw.width * raw.height);
  for (let i = 0; i < mask.length; i++) {
    mask[i] = raw.rgba[i * 4 + 3] === 0 ? 1 : 0;
  }
  return mask;
}
function prepareSharedImports(inputs, { diagnosticColorLimit = 256, limits = DEFAULT_IMPORT_LIMITS } = {}) {
  if (!Number.isSafeInteger(diagnosticColorLimit) || diagnosticColorLimit < 16) {
    fail("preparation", "invalidDiagnosticColorLimit", { limit: diagnosticColorLimit });
  }
  const union = /* @__PURE__ */ new Map();
  const exceeded = () => fail("preparation", "tooManyColors", {
    count: Object.freeze({ kind: "exceeds", value: diagnosticColorLimit }),
    maximum: 16
  });
  const scanned = inputs.map((input) => {
    validateLimits(input.width, input.height, limits);
    const sourceImage = asDecodedImage(input), raw = decodedStorage.get(sourceImage);
    let colors = Object.freeze([]);
    try {
      const scan = scanSourceColors(raw.rgba, { stoppingAfter: diagnosticColorLimit });
      if (scan.exceededLimit) {
        exceeded();
      }
      colors = scan.colors;
    } catch (error) {
      if (error.code === "partiallyTransparentPixel") {
        fail("preparation", error.code, error.details);
      }
      if (error.code !== "noPixels") {
        throw error;
      }
    }
    for (const color of colors) {
      union.set(colorKey(color), color);
    }
    if (union.size > diagnosticColorLimit) {
      exceeded();
    }
    return { sourceImage, raw, colors };
  });
  if (!union.size) {
    fail("preparation", "noVisiblePixels");
  }
  if (union.size > 16) {
    fail("preparation", "tooManyColors", {
      count: Object.freeze({ kind: "exact", value: union.size }),
      maximum: 16
    });
  }
  const sourceColors = Object.freeze([...union.values()]);
  const { recognition, mappings } = proposeImport(sourceColors, null);
  const targets = new Map(mappings.map((m) => [colorKey(m.sourceColor), m.targetIndex]));
  const pictures = scanned.map(
    ({ sourceImage, raw, colors }) => new PreparedImageImport({
      sourceImage,
      metadata: null,
      colors,
      mappings: immutableMappings(
        colors.map((sourceColor) => ({ sourceColor, targetIndex: targets.get(colorKey(sourceColor)) }))
      ),
      mask: transparencyMask(raw),
      status: recognition.kind === "canonical" ? "alreadyCanonical" : "needsMapping",
      recognition
    })
  );
  return Object.freeze({
    sourceColors,
    proposedMappings: mappings,
    sourcePaletteRecognition: recognition,
    pictures: Object.freeze(pictures)
  });
}
function evenColumnPairingBias(input) {
  const image = decodedStorage.get(asDecodedImage(input));
  if (image.width < 3) {
    return null;
  }
  let evenMatches = 0, evenPairs = 0, oddMatches = 0, oddPairs = 0;
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width - 1; x++) {
      const a = (y * image.width + x) * 4, b = a + 4;
      const matches = [0, 1, 2, 3].every((c) => image.rgba[a + c] === image.rgba[b + c]);
      if (x % 2 === 0) {
        evenPairs++;
        if (matches) {
          evenMatches++;
        }
      } else {
        oddPairs++;
        if (matches) {
          oddMatches++;
        }
      }
    }
  }
  return evenMatches / evenPairs - oddMatches / oddPairs;
}
function evenColumnPhaseIndex(firstInput, secondInput) {
  const first = asDecodedImage(firstInput), second = asDecodedImage(secondInput);
  if (first.width !== second.width || first.height !== second.height || first.colorSpace !== second.colorSpace || first.alphaMode !== second.alphaMode) {
    return null;
  }
  const a = evenColumnPairingBias(first), b = evenColumnPairingBias(second);
  if (a === null || b === null || Math.abs(a - b) < 0.02) {
    return null;
  }
  return a > b ? 0 : 1;
}
function reconstructIntent({ evenColumns, oddColumns, limits = DEFAULT_IMPORT_LIMITS }) {
  const even = decodedStorage.get(asDecodedImage(evenColumns)), odd = decodedStorage.get(asDecodedImage(oddColumns));
  if (even.width !== odd.width || even.height !== odd.height) {
    fail("relatedPhase", "mismatchedDimensions");
  }
  if (even.colorSpace !== odd.colorSpace || even.alphaMode !== odd.alphaMode) {
    fail("relatedPhase", "incompatiblePixelFormat");
  }
  validateLimits(even.width, even.height, limits);
  const rgba = new Uint8Array(even.rgba);
  for (let y = 0; y < even.height; y++) {
    for (let x = 1; x < even.width; x += 2) {
      const offset = (y * even.width + x) * 4;
      rgba.set(odd.rgba.subarray(offset, offset + 4), offset);
    }
  }
  return createDecodedRGBAImage({
    width: even.width,
    height: even.height,
    rgba,
    colorSpace: even.colorSpace,
    alphaMode: even.alphaMode
  });
}
var PreparedRelatedPhases = class {
  constructor(values) {
    relatedStorage.set(this, values);
    importValueKinds.set(this, "relatedPrepared");
    Object.freeze(this);
  }
  get phaseA() {
    return relatedStorage.get(this).phaseA;
  }
  get phaseB() {
    return relatedStorage.get(this).phaseB;
  }
  get intent() {
    return relatedStorage.get(this).intent;
  }
  get evenColumnPhase() {
    return relatedStorage.get(this).evenColumnPhase;
  }
  get phaseOnlyColors() {
    return relatedStorage.get(this).phaseOnlyColors;
  }
  accept(state = this.intent.makeMappingState()) {
    if (!mappingStorage.has(state)) {
      fail("mapping", "invalidMappingState");
    }
    const intent = this.intent.accept(state);
    const available = Array.from(intent.unusedCanonicalIndices);
    const phaseOnlyKeys = new Set(this.phaseOnlyColors.map(colorKey));
    const preferred = relatedStorage.get(this).matchingPaletteMappings?.filter(
      (mapping) => phaseOnlyKeys.has(colorKey(mapping.sourceColor))
    );
    const extra = preferred?.every((mapping) => available.includes(mapping.targetIndex)) ? preferred : proposeAvailableMappings(this.phaseOnlyColors, available);
    const sharedMappings = immutableMappings([...intent.acceptedMappings, ...extra]);
    const byColor = new Map(sharedMappings.map((m) => [colorKey(m.sourceColor), m.targetIndex]));
    const accept = (phase) => phase.accept(
      phase.sourceColors.map((sourceColor) => ({
        sourceColor,
        targetIndex: byColor.get(colorKey(sourceColor))
      }))
    );
    const accepted = Object.freeze({
      intent,
      phaseA: accept(this.phaseA),
      phaseB: accept(this.phaseB),
      evenColumnPhase: this.evenColumnPhase,
      sharedMappings,
      phaseOnlyMappings: extra
    });
    importValueKinds.set(accepted, "relatedAccepted");
    return accepted;
  }
};
function prepareRelatedPhases({
  phaseA,
  phaseB,
  evenColumnPhase = "phaseB",
  limits = DEFAULT_IMPORT_LIMITS
}) {
  if (!preparedStorage.has(phaseA) || !preparedStorage.has(phaseB)) {
    fail("relatedPhase", "invalidPreparedImport");
  }
  if (!["phaseA", "phaseB"].includes(evenColumnPhase)) {
    fail("relatedPhase", "invalidPhaseRole");
  }
  const even = evenColumnPhase === "phaseA" ? phaseA : phaseB, odd = evenColumnPhase === "phaseA" ? phaseB : phaseA;
  const raster = reconstructIntent({
    evenColumns: even.sourceImage,
    oddColumns: odd.sourceImage,
    limits
  });
  const union = new Map(
    [...phaseA.sourceColors, ...phaseB.sourceColors].map((c) => [colorKey(c), c])
  );
  if (union.size > 16) {
    fail("relatedPhase", "tooManySourceColors", { count: union.size, maximum: 16 });
  }
  const intent = prepareImageImport(raster, { limits }), used = new Set(intent.sourceColors.map(colorKey));
  const phaseOnlyColors = immutableColors(
    [...union.values()].filter((c) => !used.has(colorKey(c))).sort((a, b) => a.r - b.r || a.g - b.g || a.b - b.b)
  );
  return new PreparedRelatedPhases({ phaseA, phaseB, intent, evenColumnPhase, phaseOnlyColors });
}

// src/internal/crt-geom-deluxe/parameters.js
var f5 = Math.fround;
var FLOAT_PI = 3.141592502593994;
var UNIT2 = Float32Array.from({ length: 256 }, (_, v) => f5(v / 255));
function roundEven(value) {
  const rounded = Math.round(value);
  return rounded - value === 0.5 && rounded % 2 !== 0 ? rounded - 1 : rounded;
}
function byte(value) {
  if (!(value > 0)) return 0;
  if (!(value < 1)) return 255;
  return roundEven(f5(value * 255));
}
function crtGeomDeluxeParameters(settings) {
  return {
    radius: f5(settings.radius),
    tubeGamma: f5(settings.crtGamma),
    spotSize: f5(settings.spotSize),
    spotGrowth: f5(settings.spotGrowth),
    maskStrength: f5(settings.maskStrength),
    maskBrightBoost: f5(settings.maskBrightBoost),
    halation: f5(settings.halation),
    blurWidth: f5(settings.blurWidth),
    rasterBloom: f5(settings.rasterBloom),
    overscan: 1
  };
}
function colorAdjustment(settings) {
  const brightness = f5(f5(Math.round(settings.brightness * 1e3)) * f5(1e-3));
  const contrast = f5(f5(Math.round(settings.contrast * 1e3)) * f5(1e-3));
  let levels = null;
  if (brightness !== 1 || contrast !== 1) {
    const step = f5(1 / 255);
    levels = Uint8Array.from({ length: 256 }, (_, value) => {
      const unit = f5(value * step);
      const adjusted = Math.min(Math.max(f5(f5(f5(unit * contrast) + brightness) - 1), 0), 1);
      return Math.trunc(f5(adjusted * 255));
    });
  }
  const saturation = settings.saturation === 1 ? null : f5(settings.saturation);
  if (!levels && saturation === null) return null;
  const [kr, kg, kb] = [f5(0.299), f5(0.587), f5(0.114)];
  return (r, g, b, target, offset) => {
    if (levels) [r, g, b] = [levels[r], levels[g], levels[b]];
    if (saturation === null) {
      target[offset] = r;
      target[offset + 1] = g;
      target[offset + 2] = b;
      return;
    }
    const [red, green, blue] = [UNIT2[r], UNIT2[g], UNIT2[b]];
    const grey = f5(f5(f5(red * kr) + f5(green * kg)) + f5(blue * kb));
    target[offset] = byte(f5(grey + f5(f5(red - grey) * saturation)));
    target[offset + 1] = byte(f5(grey + f5(f5(green - grey) * saturation)));
    target[offset + 2] = byte(f5(grey + f5(f5(blue - grey) * saturation)));
  };
}
function lowpassTaps(width) {
  if (width < 960) return null;
  const halfCutoff = f5(500 / width);
  const halfTransition = f5(40 / width);
  const start = f5(halfCutoff - f5(0.5 * halfTransition));
  const end = f5(halfCutoff + f5(0.5 * halfTransition));
  const overNyquist = Math.max(0, f5(end - 0.5));
  const taps2 = [f5(f5(end + start) - f5(f5(overNyquist * overNyquist) / f5(end - start)))];
  const twoPi = f5(2 * FLOAT_PI);
  for (let offset = 1; offset <= 7; offset++) {
    const angle = f5(twoPi * offset);
    const difference = f5(f5(Math.cos(f5(angle * start))) - f5(Math.cos(f5(angle * Math.min(end, 0.5)))));
    taps2.push(f5(f5(2 * difference) / f5(f5(angle * angle) * f5(end - start))));
  }
  return Float32Array.from(taps2);
}
function gaussianTaps(width, height, blurWidth) {
  return [f5(width), f5(f5(height) / f5(0.75))].map((extent) => {
    const radius = f5(f5(blurWidth * extent) / 320);
    const taps2 = Array.from({ length: 9 }, (_, i) => f5(Math.exp(f5(f5(-(i * i) / radius) / radius))));
    let sum = 0;
    for (let i = 1; i <= 8; i++) sum = f5(sum + taps2[i]);
    taps2.push(f5(1 / f5(1 + f5(2 * sum))));
    return Float32Array.from(taps2);
  });
}
function reductions(width, height) {
  const passes = [];
  let reducedWidth = width;
  let reducedHeight = height;
  let normalization = f5(1 / (width * height));
  do {
    reducedWidth = Math.trunc((reducedWidth + 7) / 8);
    reducedHeight = Math.trunc((reducedHeight + 7) / 8);
    normalization = f5(normalization * 64);
    const last = reducedWidth === 1 && reducedHeight === 1;
    passes.push({ width: reducedWidth, height: reducedHeight, gain: last ? normalization : 1 });
  } while (reducedWidth > 1 || reducedHeight > 1);
  return passes;
}
function phosphorTables(gamma) {
  const inverse = f5(1 / gamma);
  const decay = f5(0.04);
  const light = (color, previous) => byte(f5(Math.pow(f5(f5(Math.pow(color, gamma)) + f5(decay * f5(Math.pow(previous, gamma)))), inverse)));
  return {
    redGreen: Uint8Array.from({ length: 256 }, (_, v) => light(UNIT2[v], UNIT2[v])),
    blue: Uint8Array.from({ length: 256 }, (_, v) => light(UNIT2[v], UNIT2[v & 252]))
  };
}
function lightTable(gamma) {
  return Float32Array.from(UNIT2, (unit) => f5(Math.pow(unit, gamma)));
}

// src/internal/crt-geom-deluxe/renderer.js
var f6 = Math.fround;
var LARGEST_FRACTION = f6(1 - 2 ** -24);
var maximum = (a, b) => Number.isNaN(a) ? b : Number.isNaN(b) ? a : Math.max(a, b);
var minimum = (a, b) => Number.isNaN(a) ? b : Number.isNaN(b) ? a : Math.min(a, b);
var clamp2 = (value) => minimum(maximum(value, 0), 1);
var smaller = (a, b) => b < a ? b : a;
function inputPlane(picture, settings) {
  const { width, height } = picture;
  const adjust = colorAdjustment(settings);
  const rgb = new Uint8Array(width * height * 3);
  if (picture.rgba) {
    const { rgba } = picture;
    for (let i = 0, o = 0; o < rgb.length; i += 4, o += 3) {
      if (adjust) adjust(rgba[i], rgba[i + 1], rgba[i + 2], rgb, o);
      else [rgb[o], rgb[o + 1], rgb[o + 2]] = [rgba[i], rgba[i + 1], rgba[i + 2]];
    }
  } else {
    const palette = new Uint8Array(48);
    CANONICAL_PALETTE.forEach(({ r, g, b }, index) => {
      if (adjust) adjust(r, g, b, palette, index * 3);
      else palette.set([r, g, b], index * 3);
    });
    for (let i = 0, o = 0; i < picture.indices.length; i++, o += 3) {
      const entry = picture.indices[i] * 3;
      rgb[o] = palette[entry];
      rgb[o + 1] = palette[entry + 1];
      rgb[o + 2] = palette[entry + 2];
    }
  }
  return { width, height, rgb };
}
function crtGeomDeluxeDisplayPalette(settings) {
  const plane = inputPlane({ width: 16, height: 1, indices: Uint8Array.from({ length: 16 }, (_, i) => i) }, settings);
  return Array.from({ length: 16 }, (_, i) => ({ r: plane.rgb[i * 3], g: plane.rgb[i * 3 + 1], b: plane.rgb[i * 3 + 2] }));
}
function lowpass({ width, height, rgb }, taps2) {
  const output = new Uint8Array(rgb.length);
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      for (let channel = 0; channel < 3; channel++) {
        const value = (column) => column < 0 || column >= width ? 0 : UNIT2[rgb[(row + column) * 3 + channel]];
        let color = f6(value(x) * taps2[0]);
        for (let offset = 1; offset <= 7; offset++) {
          color = f6(color + f6(value(x - offset) * taps2[offset]));
          color = f6(color + f6(value(x + offset) * taps2[offset]));
        }
        output[(row + x) * 3 + channel] = byte(color);
      }
    }
  }
  return { width, height, rgb: output };
}
function meanBrightness(plane) {
  let level = plane;
  for (const reduction of reductions(plane.width, plane.height)) {
    const input = level;
    const scale = f6(reduction.gain / 64);
    const output = new Uint8Array(reduction.width * reduction.height * 3);
    for (let y = 0; y < reduction.height; y++) {
      for (let x = 0; x < reduction.width; x++) {
        for (let channel = 0; channel < 3; channel++) {
          let sum = 0;
          for (let sourceY = y * 8; sourceY < Math.min(y * 8 + 8, input.height); sourceY++) {
            for (let sourceX = x * 8; sourceX < Math.min(x * 8 + 8, input.width); sourceX++) {
              sum += input.rgb[(sourceY * input.width + sourceX) * 3 + channel];
            }
          }
          const mean = roundEven(f6(sum * scale));
          output[(y * reduction.width + x) * 3 + channel] = Math.min(mean, 255);
        }
      }
    }
    level = { width: reduction.width, height: reduction.height, rgb: output };
  }
  return f6(f6(f6(UNIT2[level.rgb[0]] + UNIT2[level.rgb[1]]) + UNIT2[level.rgb[2]]) / 3);
}
function phosphor({ width, height, rgb }, gamma) {
  const { redGreen, blue } = phosphorTables(gamma);
  const output = new Uint8Array(rgb.length);
  for (let o = 0; o < rgb.length; o += 3) {
    output[o] = redGreen[rgb[o]];
    output[o + 1] = redGreen[rgb[o + 1]];
    output[o + 2] = blue[rgb[o + 2]];
  }
  return { width, height, rgb: output };
}
function gaussian({ width, height, rgb }, vertical, taps2, gamma) {
  const light = lightTable(gamma);
  const inverse = f6(1 / gamma);
  const output = new Uint8Array(rgb.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      for (let channel = 0; channel < 3; channel++) {
        let sum = 0;
        for (let offset = -8; offset <= 8; offset++) {
          const sourceX = vertical ? x : Math.min(Math.max(x + offset, 0), width - 1);
          const sourceY = vertical ? Math.min(Math.max(y + offset, 0), height - 1) : y;
          sum = f6(sum + f6(light[rgb[(sourceY * width + sourceX) * 3 + channel]] * taps2[Math.abs(offset)]));
        }
        output[(y * width + x) * 3 + channel] = byte(f6(Math.pow(f6(sum * taps2[9]), inverse)));
      }
    }
  }
  return { width, height, rgb: output };
}
var planeCache = /* @__PURE__ */ new WeakMap();
function crtGeomDeluxePlanes(picture, settings) {
  const parameters = crtGeomDeluxeParameters(settings);
  const key = JSON.stringify([settings.brightness, settings.contrast, settings.saturation, settings.crtGamma, settings.blurWidth]);
  let cached = planeCache.get(picture);
  if (cached?.key !== key) {
    const gamma = parameters.tubeGamma;
    const input = inputPlane(picture, settings);
    const taps2 = lowpassTaps(input.width);
    const signal = taps2 ? lowpass(input, taps2) : input;
    const [horizontalTaps, verticalTaps] = gaussianTaps(input.width, input.height, parameters.blurWidth);
    const image = phosphor(signal, gamma);
    const blur = gaussian(gaussian(image, false, horizontalTaps, gamma), true, verticalTaps, gamma);
    cached = { key, image, blur, meanBrightness: meanBrightness(signal) };
    planeCache.set(picture, cached);
  }
  return { parameters, image: cached.image, blur: cached.blur, meanBrightness: cached.meanBrightness };
}
var VIEW_DISTANCE = 2;
var TUBE_ASPECT_Y = f6(0.75);
function projectTube(u, v, radius) {
  const r = maximum(f6(Math.sqrt(f6(f6(u * u) + f6(v * v)))), f6(1e-5));
  const k = f6(f6(Math.sin(f6(r / radius))) / r);
  const z = f6(1 - f6(Math.cos(f6(r / radius))));
  const d = f6(f6(VIEW_DISTANCE / radius) + z);
  return [f6(f6(VIEW_DISTANCE * f6(u * k)) / d), f6(f6(VIEW_DISTANCE * f6(v * k)) / d)];
}
function finalPassConstants(parameters, meanBrightness2) {
  const rasterBloom = f6(1 - f6(parameters.rasterBloom * f6(meanBrightness2 - 0.5)));
  const edgeX = projectTube(0.5, 0, parameters.radius)[0];
  const edgeY = projectTube(0, f6(0.5 * TUBE_ASPECT_Y), parameters.radius)[1];
  const spanX = f6(f6(2 * edgeX) / 1);
  const spanY = f6(f6(2 * edgeY) / TUBE_ASPECT_Y);
  const stretch = spanY >= spanX ? spanY : spanX;
  const maxWidth = f6(parameters.spotSize + parameters.spotGrowth);
  const beamNorm = f6(maxWidth / f6(1 + f6(Math.exp(f6(-1 / f6(maxWidth * maxWidth))))));
  return { rasterBloom, stretch, beamNorm };
}
function tubeCoordinates(x, y, width, height, curvature, parameters, stretch, out) {
  const u = f6(f6(x + 0.5) / width);
  const v = f6(f6(y + 0.5) / height);
  if (!curvature) {
    out[0] = f6(f6(f6(u - 0.5) / parameters.overscan) + 0.5);
    out[1] = f6(f6(f6(v - 0.5) / parameters.overscan) + 0.5);
    return;
  }
  const radius = parameters.radius;
  const distance = VIEW_DISTANCE;
  const xx = f6(f6(f6(u - 0.5) * 1) * stretch);
  const xy = f6(f6(f6(v - 0.5) * TUBE_ASPECT_Y) * stretch);
  const a = f6(f6(f6(xx * xx) + f6(xy * xy)) + f6(distance * distance));
  const b = f6(-2 * f6(f6(radius * distance) + f6(distance * distance)));
  const c = f6(f6(distance * distance) + f6(f6(2 * radius) * distance));
  const t = f6(f6(f6(-b) - f6(Math.sqrt(f6(f6(b * b) - f6(f6(4 * a) * c))))) / f6(2 * a));
  const sx = f6(f6(t * xx) / radius);
  const sy = f6(f6(t * xy) / radius);
  const r = maximum(Math.abs(f6(radius * f6(Math.acos(f6(Math.sqrt(f6(1 - f6(f6(sx * sx) + f6(sy * sy))))))))), f6(1e-5));
  const s = f6(Math.sin(f6(r / radius)));
  out[0] = f6(f6(f6(f6(sx * r) / s) / 1) + 0.5);
  out[1] = f6(f6(f6(f6(sy * r) / s) / TUBE_ASPECT_Y) + 0.5);
}
function roundedCorner(u, v) {
  const size = f6(0.01);
  const dx = f6(smaller(u, f6(1 - u)) * 1);
  const dy = f6(smaller(v, f6(1 - v)) * TUBE_ASPECT_Y);
  const ix = f6(size - smaller(dx, size));
  const iy = f6(size - smaller(dy, size));
  return clamp2(f6(f6(size - f6(Math.sqrt(f6(f6(ix * ix) + f6(iy * iy))))) * 1e3));
}
function lanczosTap(phase) {
  const p = maximum(Math.abs(f6(phase * FLOAT_PI)), f6(1e-5));
  return f6(f6(f6(2 * f6(Math.sin(p))) * f6(Math.sin(f6(p * 0.5)))) / f6(p * p));
}
var integer = (value) => Math.trunc(minimum(maximum(value, -1e6), 1e6));
function renderCRTGeomDeluxeFrame({ parameters, image, blur, meanBrightness: meanBrightness2 }, curvature, width, height) {
  const { rasterBloom, stretch, beamNorm } = finalPassConstants(parameters, meanBrightness2);
  const gamma = parameters.tubeGamma;
  const { spotSize, spotGrowth, halation, maskStrength, maskBrightBoost } = parameters;
  const blurScale = f6(parameters.blurWidth / 320);
  const maskFloor = f6(1 - f6(maskStrength * f6(1 - maskBrightBoost)));
  const maskAverage = f6(maskFloor + f6(f6(1 - maskFloor) * 0.5));
  const brightGain = f6(maskAverage / 0.5);
  const darkGain = f6(1 - maskStrength);
  const boost = f6(maskStrength * maskBrightBoost);
  const encodeThreshold = f6(31308e-7);
  const linearGain = f6(12.92);
  const encodeGain = f6(1.055);
  const encodeOffset = f6(0.055);
  const encodeExponent = f6(1 / f6(2.4));
  const edgeCoefficient = f6(0.1749);
  const imageWidth = image.width;
  const imageHeight = image.height;
  const rasterHeight = f6(imageHeight);
  const rgba = new Uint8Array(width * height * 4).fill(255);
  const quadWidth = width + width % 2;
  const tubeX = new Float32Array(quadWidth * 2);
  const tubeY = new Float32Array(quadWidth * 2);
  const rasterY = new Float32Array(quadWidth * 2);
  const point = [0, 0];
  const taps2 = [0, 0, 0, 0];
  const lines = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const color = [0, 0, 0];
  const glow = [0, 0, 0];
  const scanline = (x, y, target) => {
    for (let channel = 0; channel < 3; channel++) {
      let sum = 0;
      for (let tap = 0; tap < 4; tap++) {
        const column = x - 1 + tap;
        const value = column >= 0 && y >= 0 && column < imageWidth && y < imageHeight ? UNIT2[image.rgb[(y * imageWidth + column) * 3 + channel]] : 0;
        sum = tap === 0 ? f6(value * taps2[0]) : f6(sum + f6(value * taps2[tap]));
      }
      target[channel] = f6(Math.pow(clamp2(sum), gamma));
    }
  };
  const beam = (distance, width2) => {
    const offset = f6(distance / width2);
    return f6(f6(beamNorm * f6(Math.exp(f6(-offset * offset)))) / width2);
  };
  const oversampled = (line, step, value) => {
    const width2 = f6(spotSize + f6(spotGrowth * f6(Math.pow(value, 3))));
    const sum = f6(f6(f6(beam(line, width2) + beam(f6(line + step), width2)) / 3) + f6(beam(f6(line - step), width2) / 3));
    return f6(value * sum);
  };
  const blurPixel = (x, y, channel) => UNIT2[blur.rgb[(y * blur.width + x) * 3 + channel]];
  const index = (coordinate, count) => coordinate <= 0 ? 0 : coordinate >= count - 1 ? count - 1 : Math.trunc(coordinate);
  const edge = (distance) => {
    const g = f6(Math.exp(f6(-distance * distance)));
    return f6(f6(f6((distance < 0 ? -0.5 : 0.5) * f6(Math.sqrt(f6(1 - g)))) * f6(1 + f6(edgeCoefficient * g))) + 0.5);
  };
  const encoded = (value) => value < encodeThreshold ? f6(linearGain * value) : f6(f6(encodeGain * f6(Math.pow(value, encodeExponent))) - encodeOffset);
  for (let top = 0; top < height; top += 2) {
    for (let row = 0; row < 2; row++) {
      for (let x = 0; x < quadWidth; x++) {
        const i = row * quadWidth + x;
        tubeCoordinates(x, top + row, width, height, curvature, parameters, stretch, point);
        tubeX[i] = point[0];
        tubeY[i] = point[1];
        rasterY[i] = f6(f6(f6(f6(point[1] - 0.5) * rasterBloom) + 0.5) * rasterHeight);
      }
    }
    for (let row = 0; row < 2 && top + row < height; row++) {
      for (let x = 0; x < width; x++) {
        const here = row * quadWidth + x;
        const left = row * quadWidth + (x & ~1);
        const across = f6(rasterY[left + 1] - rasterY[left]);
        const down = f6(rasterY[quadWidth + x] - rasterY[x]);
        const offset = ((top + row) * width + x) * 4;
        const tu = tubeX[here];
        const tv = tubeY[here];
        if (!Number.isFinite(tu) || !Number.isFinite(tv)) {
          rgba[offset] = 0;
          rgba[offset + 1] = 0;
          rgba[offset + 2] = 0;
          continue;
        }
        const footprint = f6(f6(Math.abs(across) + Math.abs(down)) / 3);
        const corner = roundedCorner(tu, tv);
        const u = f6(f6(f6(tu - 0.5) * rasterBloom) + 0.5);
        const v = f6(f6(f6(tv - 0.5) * rasterBloom) + 0.5);
        const rasterX = f6(f6(u * imageWidth) - 0.5);
        const rasterYHere = f6(f6(v * imageHeight) - 0);
        const flooredX = Math.floor(rasterX);
        const flooredY = Math.floor(rasterYHere);
        const fractionX = minimum(f6(rasterX - flooredX), LARGEST_FRACTION);
        const fractionY = minimum(f6(rasterYHere - flooredY), LARGEST_FRACTION);
        const sourceX = integer(flooredX);
        const sourceY = integer(flooredY);
        taps2[0] = lanczosTap(f6(1 + fractionX));
        taps2[1] = lanczosTap(fractionX);
        taps2[2] = lanczosTap(f6(1 - fractionX));
        taps2[3] = lanczosTap(f6(2 - fractionX));
        const tapSum = f6(f6(f6(taps2[0] + taps2[1]) + taps2[2]) + taps2[3]);
        for (let tap = 0; tap < 4; tap++) taps2[tap] = f6(taps2[tap] / tapSum);
        const line = f6(fractionY - 0.5);
        scanline(sourceX, sourceY, lines[0]);
        scanline(sourceX, sourceY - 1, lines[1]);
        scanline(sourceX, sourceY + 1, lines[2]);
        const texelX = f6(f6(u * blur.width) - 0.5);
        const texelY = f6(f6(v * blur.height) - 0.5);
        const baseX = Math.floor(texelX);
        const baseY = Math.floor(texelY);
        const glowFractionX = f6(texelX - baseX);
        const glowFractionY = f6(texelY - baseY);
        const x0 = index(baseX, blur.width);
        const x1 = index(f6(baseX + 1), blur.width);
        const y0 = index(baseY, blur.height);
        const y1 = index(f6(baseY + 1), blur.height);
        const distanceX = f6(f6(smaller(u, f6(1 - u)) * 1) / blurScale);
        const distanceY = f6(f6(smaller(v, f6(1 - v)) * TUBE_ASPECT_Y) / blurScale);
        const edges = f6(edge(distanceX) * edge(distanceY));
        const dim = f6(corner * rasterBloom);
        for (let channel = 0; channel < 3; channel++) {
          let value = f6(
            f6(oversampled(line, footprint, lines[0][channel]) + oversampled(f6(line + 1), footprint, lines[1][channel])) + oversampled(f6(line - 1), footprint, lines[2][channel])
          );
          const p00 = blurPixel(x0, y0, channel);
          const p10 = blurPixel(x1, y0, channel);
          const p01 = blurPixel(x0, y1, channel);
          const p11 = blurPixel(x1, y1, channel);
          const glowTop = f6(p00 + f6(f6(p10 - p00) * glowFractionX));
          const glowBottom = f6(p01 + f6(f6(p11 - p01) * glowFractionX));
          glow[channel] = f6(Math.pow(f6(glowTop + f6(f6(glowBottom - glowTop) * glowFractionY)), gamma));
          value = f6(value + f6(f6(f6(glow[channel] * edges) - value) * halation));
          color[channel] = f6(value * dim);
        }
        const even = (x & 1) === 0;
        for (let channel = 0; channel < 3; channel++) {
          const c = color[channel];
          const dark = f6(f6(darkGain * c) + f6(f6(boost * c) * c));
          const bright = f6(f6(brightGain * c) - f6(f6(f6(1 / 0.5) - 1) * dark));
          const mask = channel === 1 === even ? 0 : 1;
          rgba[offset + channel] = byte(encoded(f6(dark + f6(f6(bright - dark) * mask))));
        }
      }
    }
  }
  return { width, height, rgba };
}
function renderCRTGeomDeluxeDisplay(picture, { settings, width, height, deviceScale }) {
  const planes = crtGeomDeluxePlanes(picture, settings);
  if (deviceScale === 1) {
    return renderCRTGeomDeluxeFrame(planes, settings.curvature, width, height);
  }
  const device = renderCRTGeomDeluxeFrame(planes, settings.curvature, width * deviceScale, height * deviceScale);
  let points = null;
  return {
    width,
    height,
    device,
    get rgba() {
      points ??= renderCRTGeomDeluxeFrame(planes, settings.curvature, width, height);
      return points.rgba;
    }
  };
}

// src/internal/crt-geom-deluxe/tolerance.js
var CRT_GEOM_DELUXE_TOLERANCE = Object.freeze({ presetMaximum: 1, shareOverOne: 1e-3, mean: 0.03 });
function crtGeomDeluxeDifference(reference, other) {
  if (reference.length !== other.length) {
    return { maximum: Infinity, shareOverOne: 1, mean: Infinity };
  }
  let maximum2 = 0;
  let overOne = 0;
  let total = 0;
  for (let offset = 0; offset < reference.length; offset += 4) {
    let pixel = 0;
    for (let channel = 0; channel < 3; channel++) {
      const difference = Math.abs(reference[offset + channel] - other[offset + channel]);
      pixel = Math.max(pixel, difference);
      total += difference;
    }
    maximum2 = Math.max(maximum2, pixel);
    if (pixel > 1) overOne += 1;
  }
  const pixels = reference.length / 4;
  return { maximum: maximum2, shareOverOne: overOne / pixels, mean: total / (pixels * 3) };
}
function withinCRTGeomDeluxeTolerance(difference, settings) {
  if (isCRTGeomDeluxeShaderPreset(settings)) {
    return difference.maximum <= CRT_GEOM_DELUXE_TOLERANCE.presetMaximum;
  }
  return difference.shareOverOne <= CRT_GEOM_DELUXE_TOLERANCE.shareOverOne && difference.mean <= CRT_GEOM_DELUXE_TOLERANCE.mean;
}

// src/internal/crt-geom-deluxe/webgl.js
var f7 = Math.fround;
var FINAL = `#version 300 es
precision highp float;
precision highp int;
precision highp usampler2D;
precision highp sampler2D;

uniform usampler2D image;
uniform usampler2D blur;
uniform sampler2D unitValues;
uniform ivec2 imageSize;
uniform ivec2 outputSize;
uniform int curvature;
uniform float radius;
uniform float tubeGamma;
uniform float spotSize;
uniform float spotGrowth;
uniform float halation;
uniform float overscan;
uniform float rasterBloom;
uniform float stretch;
uniform float beamNorm;
uniform float blurScale;
uniform float darkGain;
uniform float boost;
uniform float brightGain;
// Always 0, but unknown to the compiler; see product().
uniform uint zero;
out vec4 color;

const float PI = ${FLOAT_PI};
const vec2 TUBE_ASPECT = vec2(1.0, 0.75);

// A product rounded before it is used, as on the CPU, rather than fused into an addition.
float product(float a, float b) {
  return uintBitsToFloat(floatBitsToUint(a * b) ^ zero);
}

vec3 product3(vec3 a, float b) {
  return vec3(product(a.x, b), product(a.y, b), product(a.z, b));
}

float unit(uint value) {
  return texelFetch(unitValues, ivec2(int(value), 0), 0).r;
}

vec3 texel(usampler2D source, ivec2 position) {
  uvec3 value = texelFetch(source, position, 0).rgb;
  return vec3(unit(value.r), unit(value.g), unit(value.b));
}

float power(float value, float exponent) {
  return value <= 0.0 ? 0.0 : pow(value, exponent);
}

vec3 power3(vec3 value, float exponent) {
  return vec3(power(value.x, exponent), power(value.y, exponent), power(value.z, exponent));
}

// The tube's picture coordinates at an output pixel's center, before raster bloom. False where the CPU's are not
// numbers: beyond the curved tube's edge.
bool tubeCoordinates(ivec2 pixel, out vec2 result) {
  vec2 uv = (vec2(pixel) + 0.5) / vec2(outputSize);
  if (curvature == 0) {
    result = (uv - 0.5) / overscan + 0.5;
    return true;
  }
  vec2 xy = (uv - 0.5) * TUBE_ASPECT * stretch;
  float a = (product(xy.x, xy.x) + product(xy.y, xy.y)) + 4.0;
  float b = -2.0 * (radius * 2.0 + 4.0);
  float c = 4.0 + (2.0 * radius) * 2.0;
  float discriminant = product(b, b) - product(4.0 * a, c);
  if (!(discriminant >= 0.0)) {
    return false;
  }
  float t = (-b - sqrt(discriminant)) / (2.0 * a);
  vec2 surface = (t * xy) / radius;
  float inner = 1.0 - (product(surface.x, surface.x) + product(surface.y, surface.y));
  // The CPU takes the larger of a number and not a number as the number.
  float r = inner < 0.0 ? 1e-5 : max(abs(radius * acos(sqrt(inner))), 1e-5);
  result = ((surface * r) / sin(r / radius)) / TUBE_ASPECT + 0.5;
  return true;
}

float rasterRow(vec2 tube) {
  return product(product(tube.y - 0.5, rasterBloom) + 0.5, float(imageSize.y));
}

float roundedCorner(vec2 uv) {
  vec2 distance = min(uv, 1.0 - uv) * TUBE_ASPECT;
  vec2 inset = 0.01 - min(distance, vec2(0.01));
  return clamp((0.01 - sqrt(product(inset.x, inset.x) + product(inset.y, inset.y))) * 1000.0, 0.0, 1.0);
}

float lanczosTap(float phase) {
  float p = max(abs(phase * PI), 1e-5);
  return (2.0 * sin(p) * sin(p * 0.5)) / product(p, p);
}

// The four-tap scanline in linear light, with black beyond the picture.
vec3 scanline(int x, int y, vec4 taps) {
  vec3 sum = vec3(0.0);
  for (int tap = 0; tap < 4; tap++) {
    int column = x - 1 + tap;
    vec3 value = column >= 0 && y >= 0 && column < imageSize.x && y < imageSize.y
      ? texel(image, ivec2(column, y)) : vec3(0.0);
    sum = tap == 0 ? product3(value, taps[0]) : sum + product3(value, taps[tap]);
  }
  return power3(clamp(sum, 0.0, 1.0), tubeGamma);
}

float beam(float distance, float width) {
  float offset = distance / width;
  return product(beamNorm, exp(-product(offset, offset))) / width;
}

// Three beam samples of one scanline across the output pixel's footprint.
float oversampled(float line, float step, float value) {
  float width = spotSize + product(spotGrowth, product(product(value, value), value));
  return product(value, (beam(line, width) + beam(line + step, width)) / 3.0 + beam(line - step, width) / 3.0);
}

vec3 oversampled3(float line, float step, vec3 value) {
  return vec3(oversampled(line, step, value.x), oversampled(line, step, value.y), oversampled(line, step, value.z));
}

float edge(float distance) {
  float g = exp(-product(distance, distance));
  return product((distance < 0.0 ? -0.5 : 0.5) * sqrt(1.0 - g), 1.0 + product(0.1749, g)) + 0.5;
}

float encoded(float value) {
  return value < 0.0031308 ? product(12.92, value) : product(1.055, power(value, 1.0 / 2.4)) - 0.055;
}

float toByte(float value) {
  if (!(value > 0.0)) {
    return 0.0;
  }
  if (!(value < 1.0)) {
    return 255.0;
  }
  return roundEven(product(value, 255.0));
}

void main() {
  // The canvas's first row is the framebuffer's last.
  ivec2 pixel = ivec2(int(gl_FragCoord.x), outputSize.y - 1 - int(gl_FragCoord.y));
  // The pixel's 2x2 quad, whose differences stand for fwidth: its row's pair of columns, and its column's pair of rows.
  ivec2 quad = pixel & ~1;
  vec2 left;
  vec2 right;
  vec2 top;
  vec2 bottom;
  bool valid = tubeCoordinates(ivec2(quad.x, pixel.y), left) && tubeCoordinates(ivec2(quad.x + 1, pixel.y), right)
    && tubeCoordinates(ivec2(pixel.x, quad.y), top) && tubeCoordinates(ivec2(pixel.x, quad.y + 1), bottom);
  if (!valid) {
    color = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }
  vec2 tube = (pixel.x & 1) == 0 ? left : right;
  float footprint = (abs(rasterRow(right) - rasterRow(left)) + abs(rasterRow(bottom) - rasterRow(top))) / 3.0;

  float corner = roundedCorner(tube);
  vec2 uv = (tube - 0.5) * rasterBloom + 0.5;
  vec2 raster = vec2(product(uv.x, float(imageSize.x)) - 0.5, product(uv.y, float(imageSize.y)));
  vec2 floored = floor(raster);
  vec2 fraction = min(raster - floored, vec2(0.99999994));
  ivec2 source = ivec2(clamp(floored, -1e6, 1e6));
  vec4 taps = vec4(lanczosTap(1.0 + fraction.x), lanczosTap(fraction.x), lanczosTap(1.0 - fraction.x),
    lanczosTap(2.0 - fraction.x));
  taps = taps / (((taps.x + taps.y) + taps.z) + taps.w);
  float line = fraction.y - 0.5;
  vec3 value = (oversampled3(line, footprint, scanline(source.x, source.y, taps))
    + oversampled3(line + 1.0, footprint, scanline(source.x, source.y - 1, taps)))
    + oversampled3(line - 1.0, footprint, scanline(source.x, source.y + 1, taps));

  // The blurred glow, sampled bilinearly with the edge pixels repeated.
  vec2 texelPosition = vec2(product(uv.x, float(imageSize.x)), product(uv.y, float(imageSize.y))) - 0.5;
  vec2 base = floor(texelPosition);
  vec2 weight = texelPosition - base;
  ivec2 last = imageSize - 1;
  ivec2 first = ivec2(clamp(base, vec2(0.0), vec2(last)));
  ivec2 second = ivec2(clamp(base + 1.0, vec2(0.0), vec2(last)));
  vec3 p00 = texel(blur, first);
  vec3 p10 = texel(blur, ivec2(second.x, first.y));
  vec3 p01 = texel(blur, ivec2(first.x, second.y));
  vec3 p11 = texel(blur, second);
  vec3 glowTop = p00 + product3(p10 - p00, weight.x);
  vec3 glowBottom = p01 + product3(p11 - p01, weight.x);
  vec3 glow = power3(glowTop + product3(glowBottom - glowTop, weight.y), tubeGamma);

  vec2 distance = (min(uv, 1.0 - uv) * TUBE_ASPECT) / blurScale;
  float edges = product(edge(distance.x), edge(distance.y));
  value = value + product3(product3(glow, edges) - value, halation);
  value = product3(value, product(corner, rasterBloom));

  // The aperture mask, then sRGB encoding.
  vec3 mask = (pixel.x & 1) == 0 ? vec3(1.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
  vec3 bytes;
  for (int channel = 0; channel < 3; channel++) {
    float c = value[channel];
    float dark = product(darkGain, c) + product(product(boost, c), c);
    float bright = product(brightGain, c) - dark;
    bytes[channel] = toByte(encoded(dark + product(bright - dark, mask[channel])));
  }
  color = vec4(bytes / 255.0, 1.0);
}`;
var UNITS2 = Object.freeze({ image: 11, blur: 12, unitValues: 13 });
function createRenderer2(context) {
  const { gl } = context;
  let resources = null;
  let failed = false;
  function createResources() {
    context.prepare();
    const final = context.program(FINAL, UNITS2);
    gl.uniform1ui(final.uniforms.zero, 0);
    const unitValues = context.texture(UNITS2.unitValues);
    context.upload(UNITS2.unitValues, unitValues, gl.R32F, 256, 1, gl.RED, gl.FLOAT, UNIT2);
    return {
      generation: context.generation,
      limit: context.limit,
      final,
      unitValues,
      image: context.texture(UNITS2.image),
      blur: context.texture(UNITS2.blur),
      planes: null
    };
  }
  function bindPlanes(state, planes) {
    if (state.planes?.image === planes.image && state.planes?.blur === planes.blur) {
      return;
    }
    const { width, height } = planes.image;
    context.upload(UNITS2.image, state.image, gl.RGB8UI, width, height, gl.RGB_INTEGER, gl.UNSIGNED_BYTE, planes.image.rgb);
    context.upload(UNITS2.blur, state.blur, gl.RGB8UI, width, height, gl.RGB_INTEGER, gl.UNSIGNED_BYTE, planes.blur.rgb);
    state.planes = { image: planes.image, blur: planes.blur };
  }
  function render(planes, curvature, width, height) {
    if (resources?.generation !== context.generation) {
      resources = createResources();
    }
    const state = resources;
    const { image } = planes;
    if ([image.width, image.height, width, height].some((size) => size > state.limit) || !context.fit(width, height)) {
      return false;
    }
    for (const [unit, handle] of [[UNITS2.image, state.image], [UNITS2.blur, state.blur], [UNITS2.unitValues, state.unitValues]]) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, handle);
    }
    bindPlanes(state, planes);
    const { parameters } = planes;
    const { rasterBloom, stretch, beamNorm } = finalPassConstants(parameters, planes.meanBrightness);
    const { maskStrength, maskBrightBoost } = parameters;
    const maskFloor = f7(1 - f7(maskStrength * f7(1 - maskBrightBoost)));
    const maskAverage = f7(maskFloor + f7(f7(1 - maskFloor) * 0.5));
    const uniforms = state.final.uniforms;
    gl.useProgram(state.final.program);
    gl.uniform2i(uniforms.imageSize, image.width, image.height);
    gl.uniform2i(uniforms.outputSize, width, height);
    gl.uniform1i(uniforms.curvature, curvature ? 1 : 0);
    for (const name of ["radius", "tubeGamma", "spotSize", "spotGrowth", "halation", "overscan"]) {
      gl.uniform1f(uniforms[name], parameters[name]);
    }
    gl.uniform1f(uniforms.rasterBloom, rasterBloom);
    gl.uniform1f(uniforms.stretch, stretch);
    gl.uniform1f(uniforms.beamNorm, beamNorm);
    gl.uniform1f(uniforms.blurScale, f7(parameters.blurWidth / 320));
    gl.uniform1f(uniforms.darkGain, f7(1 - maskStrength));
    gl.uniform1f(uniforms.boost, f7(maskStrength * maskBrightBoost));
    gl.uniform1f(uniforms.brightGain, f7(maskAverage / 0.5));
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return !gl.isContextLost();
  }
  function attempt(operation) {
    if (failed || !context.usable) {
      return null;
    }
    try {
      return operation();
    } catch (error) {
      if (error instanceof WebGLUnavailable) {
        resources = null;
        failed = true;
        return null;
      }
      throw error;
    }
  }
  return {
    get usable() {
      return !failed && context.usable;
    },
    // Draws the final pass into a 2D context at its origin. Returns false, having drawn nothing, when WebGL cannot.
    draw(target, planes, curvature, width, height) {
      return attempt(() => {
        if (!render(planes, curvature, width, height)) {
          return false;
        }
        context.copy(target, width, height);
        return true;
      }) ?? false;
    },
    // The final pass's RGBA bytes, top row first, for the check below.
    read(planes, curvature, width, height) {
      return attempt(() => render(planes, curvature, width, height) ? context.read(width, height) : null);
    }
  };
}
function checkCases() {
  const width = 40;
  const height = 25;
  const rgba = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const x = i % width;
    const y = Math.floor(i / width);
    rgba.set([x * 6 & 255, y * 10 & 255, (x + y) * 13 & 255, 255], i * 4);
  }
  const picture = { width, height, rgba };
  const moved = {
    curvature: true,
    maskStrength: 0.6,
    maskBrightBoost: 0.25,
    spotSize: 0.38,
    spotGrowth: 0.2,
    rasterBloom: 0.04,
    halation: 0.2,
    blurWidth: 3.5,
    radius: 2.2,
    crtGamma: 2.8,
    brightness: 0.9,
    contrast: 1.15,
    saturation: 0.7
  };
  return [
    [picture, { curvature: true }, 75, 51],
    [picture, { curvature: false, saturation: 1.6 }, 80, 50],
    [picture, moved, 113, 75]
  ].map(([image, overrides, w, h]) => ({ picture: image, settings: normalizeCRTGeomDeluxeSettings(overrides), width: w, height: h }));
}
function checkResults2(renderer3) {
  return checkCases().map(({ picture, settings, width, height }) => {
    const planes = crtGeomDeluxePlanes(picture, settings);
    const expected = renderCRTGeomDeluxeFrame(planes, settings.curvature, width, height).rgba;
    const actual = renderer3.read(planes, settings.curvature, width, height);
    const difference = actual ? crtGeomDeluxeDifference(expected, actual) : null;
    return {
      width,
      height,
      curvature: settings.curvature,
      difference,
      passes: difference !== null && withinCRTGeomDeluxeTolerance(difference, settings)
    };
  });
}
var pageRenderer2;
var checked2;
function renderer2() {
  if (pageRenderer2 === void 0) {
    const context = sharedWebGLContext();
    pageRenderer2 = context ? createRenderer2(context) : null;
  }
  return pageRenderer2;
}
function crtGeomDeluxeWebGL() {
  if (checked2 === void 0) {
    checked2 = false;
    try {
      const page = renderer2();
      checked2 = Boolean(page && checkResults2(page).every((result) => result.passes));
    } catch {
      checked2 = false;
    }
  }
  return checked2 && pageRenderer2?.usable ? pageRenderer2 : null;
}
function renderCRTGeomDeluxeWebGLDisplay(picture, { settings, width, height, deviceScale }) {
  const renderer3 = crtGeomDeluxeWebGL();
  if (!renderer3) {
    return null;
  }
  const planes = crtGeomDeluxePlanes(picture, settings);
  const device = { width: width * deviceScale, height: height * deviceScale };
  let pointPixels = null;
  let devicePixels = null;
  return {
    width,
    height,
    get rgba() {
      pointPixels ??= renderCRTGeomDeluxeFrame(planes, settings.curvature, width, height);
      return pointPixels.rgba;
    },
    device: {
      ...device,
      // Draws into a context whose canvas has the device size. Returns whether WebGL drew it.
      draw(context) {
        if (renderer3.draw(context, planes, settings.curvature, device.width, device.height)) {
          return true;
        }
        devicePixels ??= renderCRTGeomDeluxeFrame(planes, settings.curvature, device.width, device.height);
        const pixels = context.createImageData(device.width, device.height);
        pixels.data.set(devicePixels.rgba);
        context.putImageData(pixels, 0, 0);
        return false;
      }
    }
  };
}

// src/internal/png.js
var sources = /* @__PURE__ */ new WeakMap();
function checkAbort(signal) {
  if (signal?.aborted) {
    throw new C64ImportError("pngAdapter", "aborted");
  }
}
function waitFor(promise, signal, onAbort = () => {
}) {
  if (!signal) {
    return promise;
  }
  let abort;
  const cancelled = new Promise((_, reject) => {
    abort = () => {
      onAbort();
      reject(new C64ImportError("pngAdapter", "aborted"));
    };
    signal.addEventListener("abort", abort, { once: true });
    if (signal.aborted) {
      abort();
    }
  });
  return Promise.race([promise, cancelled]).finally(
    () => signal.removeEventListener("abort", abort)
  );
}
var PNGSource = class {
  constructor(bytes, metadata) {
    sources.set(this, { bytes, metadata });
    Object.freeze(this);
  }
  get metadata() {
    return sources.get(this).metadata;
  }
  get bytes() {
    return new Uint8Array(sources.get(this).bytes);
  }
};
async function readPNGSource(input, { signal, limits = DEFAULT_IMPORT_LIMITS } = {}) {
  checkAbort(signal);
  if (sources.has(input)) {
    validateLimits(input.metadata.width, input.metadata.height, limits);
    return input;
  }
  let bytes;
  if (typeof Blob !== "undefined" && input instanceof Blob) {
    const prefix = new Uint8Array(await waitFor(input.slice(0, 33).arrayBuffer(), signal));
    checkAbort(signal);
    const header = inspectPNGHeader(prefix);
    validateLimits(header.width, header.height, limits);
    bytes = new Uint8Array(await waitFor(input.arrayBuffer(), signal));
  } else if (input instanceof ArrayBuffer) {
    bytes = new Uint8Array(input.slice(0));
  } else if (input instanceof Uint8Array) {
    bytes = new Uint8Array(input);
  } else {
    throw new C64ImportError("pngAdapter", "invalidPNGInput");
  }
  checkAbort(signal);
  const metadata = readPNGMetadata(bytes);
  validateLimits(metadata.width, metadata.height, limits);
  return new PNGSource(bytes, metadata);
}
async function decodePNG(input, { signal, limits = DEFAULT_IMPORT_LIMITS } = {}) {
  const source = await readPNGSource(input, { signal, limits });
  checkAbort(signal);
  if (typeof document === "undefined" || typeof Image === "undefined") {
    throw new C64ImportError("pngAdapter", "browserUnavailable");
  }
  const image = new Image();
  const url = URL.createObjectURL(new Blob([sources.get(source).bytes], { type: "image/png" }));
  let canvas;
  try {
    image.src = url;
    try {
      await waitFor(image.decode(), signal, () => {
        image.src = "";
      });
    } catch (error) {
      if (error instanceof C64ImportError) {
        throw error;
      }
      throw new C64ImportError("pngAdapter", "unreadableImage");
    }
    checkAbort(signal);
    const width = image.naturalWidth, height = image.naturalHeight;
    validateLimits(width, height, limits);
    canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { willReadFrequently: true, colorSpace: "srgb" });
    if (!context) {
      throw new C64ImportError("pngAdapter", "imageConversionFailed");
    }
    context.imageSmoothingEnabled = false;
    context.drawImage(image, 0, 0);
    const decoded = createDecodedRGBAImage({
      width,
      height,
      rgba: context.getImageData(0, 0, width, height).data,
      colorSpace: "sRGB",
      alphaMode: "straight"
    });
    checkAbort(signal);
    return Object.freeze({ image: decoded, metadata: source.metadata });
  } finally {
    image.src = "";
    URL.revokeObjectURL(url);
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
  }
}
async function preparePNG(input, { signal, limits = DEFAULT_IMPORT_LIMITS, diagnosticColorLimit = 256 } = {}) {
  checkAbort(signal);
  if (!Number.isSafeInteger(diagnosticColorLimit) || diagnosticColorLimit < 16) {
    throw new C64ImportError("preparation", "invalidDiagnosticColorLimit", {
      limit: diagnosticColorLimit
    });
  }
  const decoded = await decodePNG(input, { signal, limits });
  checkAbort(signal);
  const result = prepareImageImport(decoded.image, {
    metadata: decoded.metadata,
    limits,
    diagnosticColorLimit
  });
  checkAbort(signal);
  return result;
}

// src/internal/picture.js
var storage = /* @__PURE__ */ new WeakMap();
var PICTURE_KINDS = Object.freeze(["c64", "rgb"]);
var PreparedPicture = class {
  constructor(values) {
    storage.set(this, values);
    importValueKinds.set(this, "picture");
    Object.freeze(this);
  }
  // "c64" or "rgb".
  get kind() {
    return storage.get(this).kind;
  }
  get width() {
    return storage.get(this).width;
  }
  get height() {
    return storage.get(this).height;
  }
  // C64 art's prepared import, which the display accepts with its proposed mapping or a caller's; null otherwise.
  get preparedImport() {
    return storage.get(this).prepared ?? null;
  }
  // Whether C64 art's own colors are C64 colors, which a caller who named the kind may still want to know; null for a
  // picture in its own colors.
  get hasC64Colors() {
    const prepared = this.preparedImport;
    return prepared && hasC64Colors(prepared);
  }
};
function pictureValues(picture) {
  return storage.get(picture);
}
function createPicture(values) {
  return new PreparedPicture(values);
}
function rgbPicture(decoded) {
  const { width, height, alphaMode } = decoded;
  const bytes = decoded.rgba;
  const straight = new Uint8Array(bytes.length);
  const premultiplied = new Uint8Array(bytes.length);
  let visible = false;
  for (let o = 0; o < bytes.length; o += 4) {
    const alpha = bytes[o + 3];
    visible ||= alpha !== 0;
    straight[o + 3] = premultiplied[o + 3] = alpha;
    for (let c = o; c < o + 3; c++) {
      if (alphaMode === "premultiplied") {
        premultiplied[c] = bytes[c];
        straight[c] = alpha ? Math.round(bytes[c] * 255 / alpha) : 0;
      } else {
        straight[c] = bytes[c];
        premultiplied[c] = Math.round(bytes[c] * alpha / 255);
      }
    }
  }
  if (!visible) {
    throw new C64ImportError("preparation", "noVisiblePixels");
  }
  return new PreparedPicture({ kind: "rgb", width, height, straight, premultiplied });
}
function preparePicture(input, { kind, metadata = null, limits, diagnosticColorLimit = 256 } = {}) {
  if (kind !== void 0 && !PICTURE_KINDS.includes(kind)) {
    throw new C64ImportError("preparation", "invalidPictureKind", { kind });
  }
  const decoded = importValueKinds.get(input) === "decoded" ? input : createDecodedRGBAImage(input);
  if (kind === "rgb") {
    validateLimits(decoded.width, decoded.height, limits);
    return rgbPicture(decoded);
  }
  try {
    const prepared = prepareImageImport(decoded, { metadata, limits, diagnosticColorLimit });
    if (kind === "c64" || hasC64Colors(prepared)) {
      return new PreparedPicture({ kind: "c64", width: decoded.width, height: decoded.height, prepared });
    }
  } catch (error) {
    if (kind === "c64" || !(error instanceof C64ImportError) || !["tooManyColors", "partiallyTransparentPixel"].includes(error.code)) {
      throw error;
    }
  }
  return rgbPicture(decoded);
}
async function preparePNGPicture(input, { kind, signal, limits, diagnosticColorLimit = 256 } = {}) {
  const decoded = await decodePNG(input, { signal, limits });
  if (signal?.aborted) {
    throw new C64ImportError("pngAdapter", "aborted");
  }
  return preparePicture(decoded.image, { kind, metadata: decoded.metadata, limits, diagnosticColorLimit });
}

// src/internal/gif.js
var MAXIMUM_ANIMATION_PIXEL_COUNT = 33554432;
function fail2(code, details) {
  throw new C64ImportError("gifAdapter", code, details);
}
function isGIF(bytes) {
  return bytes.length >= 6 && bytes[0] === 71 && bytes[1] === 73 && bytes[2] === 70 && bytes[3] === 56 && (bytes[4] === 55 || bytes[4] === 57) && bytes[5] === 97;
}
function gifScreenSize(bytes) {
  if (!isGIF(bytes) || bytes.length < 10) {
    fail2("invalidGIF");
  }
  return { width: bytes[6] | bytes[7] << 8, height: bytes[8] | bytes[9] << 8 };
}
var TRUNCATED = /* @__PURE__ */ Symbol("truncated");
function reader(bytes) {
  let offset = 0;
  const need = (count) => {
    if (offset + count > bytes.length) {
      throw TRUNCATED;
    }
  };
  return {
    get offset() {
      return offset;
    },
    byte() {
      need(1);
      return bytes[offset++];
    },
    short() {
      need(2);
      offset += 2;
      return bytes[offset - 2] | bytes[offset - 1] << 8;
    },
    bytes(count) {
      need(count);
      offset += count;
      return bytes.subarray(offset - count, offset);
    },
    // A run of data sub-blocks up to its zero-length terminator, joined.
    subBlocks() {
      const chunks = [];
      let total = 0;
      for (let size = this.byte(); size !== 0; size = this.byte()) {
        chunks.push(this.bytes(size));
        total += size;
      }
      if (chunks.length === 1) {
        return chunks[0];
      }
      const data = new Uint8Array(total);
      let position = 0;
      for (const chunk of chunks) {
        data.set(chunk, position);
        position += chunk.length;
      }
      return data;
    }
  };
}
function colorTable(read, size) {
  const entries = read.bytes(size * 3), table = new Int32Array(size);
  for (let i = 0; i < size; i++) {
    table[i] = entries[i * 3] << 16 | entries[i * 3 + 1] << 8 | entries[i * 3 + 2];
  }
  return table;
}
function decodeLZW(data, minimumCodeSize, pixelCount) {
  const indices = new Uint8Array(pixelCount);
  if (minimumCodeSize < 1 || minimumCodeSize > 11) {
    return { indices, count: 0 };
  }
  const clear = 1 << minimumCodeSize, end = clear + 1;
  const prefix = new Uint16Array(4096), suffix = new Uint8Array(4096), first = new Uint8Array(4096), lengths = new Uint16Array(4096);
  for (let code = 0; code < clear; code++) {
    suffix[code] = first[code] = code;
    lengths[code] = 1;
  }
  let codeSize = minimumCodeSize + 1, next = end + 1, previous = -1, bits = 0, bitCount = 0, count = 0;
  for (let i = 0; i < data.length && count < pixelCount; i++) {
    bits |= data[i] << bitCount;
    bitCount += 8;
    while (bitCount >= codeSize && count < pixelCount) {
      const code = bits & (1 << codeSize) - 1;
      bits >>>= codeSize;
      bitCount -= codeSize;
      if (code === clear) {
        codeSize = minimumCodeSize + 1;
        next = end + 1;
        previous = -1;
        continue;
      }
      if (code === end) {
        return { indices, count };
      }
      if (previous === -1) {
        if (code >= clear) {
          return { indices, count };
        }
        indices[count++] = code;
        previous = code;
        continue;
      }
      if (code > next || code === next && next === 4096) {
        return { indices, count };
      }
      if (next < 4096) {
        prefix[next] = previous;
        suffix[next] = code === next ? first[previous] : first[code];
        first[next] = first[previous];
        lengths[next] = lengths[previous] + 1;
        next++;
        if (next === 1 << codeSize && codeSize < 12) {
          codeSize++;
        }
      }
      const length = lengths[code];
      let position = count + length - 1;
      for (let entry = code; ; entry = prefix[entry]) {
        if (position < pixelCount) {
          indices[position] = suffix[entry];
        }
        if (lengths[entry] === 1) {
          break;
        }
        position--;
      }
      count = Math.min(pixelCount, count + length);
      previous = code;
    }
  }
  return { indices, count };
}
function rowOrder(height, interlaced) {
  const rows = new Uint32Array(height);
  if (!interlaced) {
    for (let y = 0; y < height; y++) rows[y] = y;
    return rows;
  }
  let row = 0;
  for (const [start, step] of [[0, 8], [4, 8], [2, 4], [1, 2]]) {
    for (let y = start; y < height; y += step) rows[row++] = y;
  }
  return rows;
}
function readBlocks(bytes) {
  const read = reader(bytes);
  read.bytes(6);
  const screenWidth = read.short(), screenHeight = read.short(), packed = read.byte();
  read.byte();
  read.byte();
  const globalTable = packed & 128 ? colorTable(read, 2 << (packed & 7)) : null;
  const images = [];
  let control = null, loopCount = null;
  try {
    for (; ; ) {
      const introducer = read.byte();
      if (introducer === 59) {
        break;
      }
      if (introducer === 33) {
        const label = read.byte();
        if (label === 249) {
          const data = read.subBlocks();
          if (data.length >= 4) {
            control = {
              disposal: data[0] >> 2 & 7,
              transparentIndex: data[0] & 1 ? data[3] : -1,
              delayMilliseconds: (data[1] | data[2] << 8) * 10
            };
          }
        } else if (label === 255) {
          const size = read.byte(), identifier = String.fromCharCode(...read.bytes(size));
          for (let block = read.byte(); block !== 0; block = read.byte()) {
            const data = read.bytes(block);
            if (loopCount === null && (identifier === "NETSCAPE2.0" || identifier === "ANIMEXTS1.0") && data.length >= 3 && data[0] === 1) {
              loopCount = data[1] | data[2] << 8;
            }
          }
        } else {
          read.subBlocks();
        }
      } else if (introducer === 44) {
        const left = read.short(), top = read.short(), width = read.short(), height = read.short(), flags = read.byte();
        const table = flags & 128 ? colorTable(read, 2 << (flags & 7)) : globalTable;
        const minimumCodeSize = read.byte(), data = read.subBlocks();
        images.push({ left, top, width, height, interlaced: (flags & 64) !== 0, table, minimumCodeSize, data, control });
        control = null;
      } else {
        break;
      }
    }
  } catch (error) {
    if (error !== TRUNCATED) {
      throw error;
    }
  }
  return { screenWidth, screenHeight, images, loopCount };
}
function decodeGIF(bytes, { limits = DEFAULT_IMPORT_LIMITS } = {}) {
  if (!isGIF(bytes)) {
    fail2("invalidGIF");
  }
  let blocks;
  try {
    blocks = readBlocks(bytes);
  } catch (error) {
    if (error === TRUNCATED) {
      fail2("unreadableImage");
    }
    throw error;
  }
  const { images, loopCount } = blocks;
  if (!images.length) {
    fail2("noFrames");
  }
  let { screenWidth: width, screenHeight: height } = blocks;
  if (width === 0 || height === 0) {
    width = Math.max(...images.map((image) => image.left + image.width));
    height = Math.max(...images.map((image) => image.top + image.height));
  }
  validateLimits(width, height, limits);
  if (images.length * width * height > MAXIMUM_ANIMATION_PIXEL_COUNT) {
    fail2("animationTooLarge", { frameCount: images.length, width, height, maximumPixelCount: MAXIMUM_ANIMATION_PIXEL_COUNT });
  }
  const canvas = new Uint8Array(width * height * 4);
  const frames = [];
  let disposal = null;
  for (const image of images) {
    if (disposal?.saved) {
      canvas.set(disposal.saved);
    } else if (disposal?.clear) {
      const { left, top, right, bottom } = disposal.clear;
      for (let y = top; y < bottom; y++) {
        canvas.fill(0, (y * width + left) * 4, (y * width + right) * 4);
      }
    }
    const control = image.control ?? { disposal: 0, transparentIndex: -1, delayMilliseconds: 0 };
    const saved = control.disposal === 3 ? canvas.slice() : null;
    const { indices, count } = decodeLZW(image.data, image.minimumCodeSize, image.width * image.height);
    const rows = rowOrder(image.height, image.interlaced), table = image.table;
    for (let i = 0; i < count; i++) {
      const index = indices[i];
      if (index === control.transparentIndex) {
        continue;
      }
      const x = image.left + i % image.width, y = image.top + rows[Math.floor(i / image.width)];
      if (x >= width || y >= height) {
        continue;
      }
      const color = table && index < table.length ? table[index] : 0, offset = (y * width + x) * 4;
      canvas[offset] = color >> 16;
      canvas[offset + 1] = color >> 8 & 255;
      canvas[offset + 2] = color & 255;
      canvas[offset + 3] = 255;
    }
    frames.push(Object.freeze({ rgba: canvas.slice(), delayMilliseconds: control.delayMilliseconds }));
    disposal = control.disposal === 3 ? { saved } : control.disposal === 2 ? {
      clear: {
        left: Math.min(image.left, width),
        top: Math.min(image.top, height),
        right: Math.min(image.left + image.width, width),
        bottom: Math.min(image.top + image.height, height)
      }
    } : null;
  }
  return Object.freeze({ width, height, frames: Object.freeze(frames), loopCount });
}

// src/internal/animation.js
var storage2 = /* @__PURE__ */ new WeakMap();
function gifFrameDuration(delayMilliseconds) {
  return delayMilliseconds <= 10 ? 100 : delayMilliseconds;
}
var PreparedAnimation = class {
  constructor(values) {
    storage2.set(this, values);
    importValueKinds.set(this, "animation");
    Object.freeze(this);
  }
  // "c64" or "rgb", for every frame.
  get kind() {
    return storage2.get(this).kind;
  }
  get width() {
    return storage2.get(this).width;
  }
  get height() {
    return storage2.get(this).height;
  }
  // Each frame's picture, its delay as encoded, and the time it shows, in milliseconds.
  get frames() {
    return storage2.get(this).frames;
  }
  // How many times the animation plays: Infinity, or a count of at least one.
  get iterations() {
    return storage2.get(this).iterations;
  }
  // Whether C64 art's colors, across every frame, are C64 colors; null for pictures in their own colors.
  get hasC64Colors() {
    const { shared: shared2 } = storage2.get(this);
    return shared2 && hasC64Colors(shared2);
  }
};
function animationValues(animation) {
  return storage2.get(animation);
}
function hasVisiblePixel(rgba) {
  for (let offset = 3; offset < rgba.length; offset += 4) {
    if (rgba[offset] !== 0) {
      return true;
    }
  }
  return false;
}
function prepareAnimation({ width, height, frames, loopCount }, { kind, limits, diagnosticColorLimit }) {
  validateLimits(width, height, limits);
  let shared2 = null;
  if (kind !== "rgb") {
    try {
      const candidate = prepareSharedImports(
        frames.map(({ rgba }) => ({ width, height, rgba })),
        { limits, diagnosticColorLimit }
      );
      if (kind === "c64" || hasC64Colors(candidate)) {
        shared2 = candidate;
      }
    } catch (error) {
      if (kind === "c64" || !(error instanceof C64ImportError) || !["tooManyColors", "partiallyTransparentPixel"].includes(error.code)) {
        throw error;
      }
    }
  }
  if (!shared2 && !frames.some(({ rgba }) => hasVisiblePixel(rgba))) {
    throw new C64ImportError("preparation", "noVisiblePixels");
  }
  const pictures = shared2 ? shared2.pictures.map((prepared) => createPicture({ kind: "c64", width, height, prepared })) : frames.map(({ rgba }) => createPicture({ kind: "rgb", width, height, straight: rgba, premultiplied: rgba }));
  return new PreparedAnimation({
    kind: shared2 ? "c64" : "rgb",
    width,
    height,
    shared: shared2,
    sourceColors: shared2?.sourceColors ?? null,
    frames: Object.freeze(
      frames.map(
        ({ delayMilliseconds }, i) => Object.freeze({
          picture: pictures[i],
          delayMilliseconds,
          durationMilliseconds: gifFrameDuration(delayMilliseconds)
        })
      )
    ),
    // Without a loop count a GIF plays once; a count of zero loops forever, and any other repeats it that many times.
    iterations: loopCount === null ? 1 : loopCount === 0 ? Infinity : loopCount + 1
  });
}
function checkAbort2(signal) {
  if (signal?.aborted) {
    throw new C64ImportError("gifAdapter", "aborted");
  }
}
function abortable(promise, signal) {
  if (!signal) {
    return promise;
  }
  let abort;
  const aborted = new Promise((_, reject) => {
    abort = () => reject(new C64ImportError("gifAdapter", "aborted"));
    signal.addEventListener("abort", abort, { once: true });
    if (signal.aborted) {
      abort();
    }
  });
  return Promise.race([promise, aborted]).finally(() => signal.removeEventListener("abort", abort));
}
async function readGIFBytes(input, signal, limits) {
  checkAbort2(signal);
  let bytes;
  if (typeof Blob !== "undefined" && input instanceof Blob) {
    const { width, height } = gifScreenSize(new Uint8Array(await abortable(input.slice(0, 10).arrayBuffer(), signal)));
    if (width && height) {
      validateLimits(width, height, limits);
    }
    bytes = new Uint8Array(await abortable(input.arrayBuffer(), signal));
  } else if (input instanceof ArrayBuffer) {
    bytes = new Uint8Array(input.slice(0));
  } else if (input instanceof Uint8Array) {
    bytes = new Uint8Array(input);
  } else {
    throw new C64ImportError("gifAdapter", "invalidGIFInput");
  }
  checkAbort2(signal);
  return bytes;
}
async function prepareGIFAnimation(input, { kind, signal, limits, diagnosticColorLimit = 256 } = {}) {
  if (kind !== void 0 && !PICTURE_KINDS.includes(kind)) {
    throw new C64ImportError("preparation", "invalidPictureKind", { kind });
  }
  const bytes = await readGIFBytes(input, signal, limits);
  const decoded = decodeGIF(bytes, { limits });
  return prepareAnimation(decoded, { kind, limits, diagnosticColorLimit });
}
async function prepareImageFile(input, options = {}) {
  let signature = input;
  if (typeof Blob !== "undefined" && input instanceof Blob) {
    signature = new Uint8Array(await input.slice(0, 6).arrayBuffer());
  } else if (input instanceof ArrayBuffer) {
    signature = new Uint8Array(input, 0, Math.min(6, input.byteLength));
  }
  return signature instanceof Uint8Array && isGIF(signature) ? prepareGIFAnimation(input, options) : preparePNGPicture(input, options);
}

// src/internal/controller.js
function controllerError(code, details = {}, cause) {
  const error = new C64ImportError("controller", code, details);
  if (cause !== void 0) {
    error.cause = cause;
  }
  return error;
}
function withControllerError(code, operation) {
  try {
    return operation();
  } catch (error) {
    throw error instanceof C64ImportError ? error : controllerError(code, {}, error);
  }
}
function validateOptions(value, keys) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw controllerError("invalidOptions");
  }
  for (const key of Object.keys(value)) {
    if (!keys.includes(key)) {
      throw controllerError("invalidOptions", { key });
    }
  }
}
function validateOutput2(value) {
  return withControllerError("invalidOutput", () => validateOutput(value));
}
var RENDERERS = Object.freeze(["auto", "vice", "crt-geom-deluxe"]);
var DEFAULT_RENDERER = "auto";
function activeRenderer(renderer3, pictureKind) {
  return renderer3 !== "auto" ? renderer3 : pictureKind === "rgb" ? "crt-geom-deluxe" : "vice";
}
function displayPalette(settings, renderer3 = "vice") {
  if (renderer3 === "crt-geom-deluxe") {
    return crtGeomDeluxeDisplayPalette(crtGeomDeluxeSettings(settings)).map(({ r, g, b }) => Uint8ClampedArray.of(r, g, b));
  }
  return createVICEPalette(viceResourceSettings(settings, settings.chipRevision));
}
function validateMode(value) {
  if (!["pixels", "display"].includes(value)) {
    throw controllerError("invalidMode");
  }
  return value;
}
function validateRenderer(value) {
  if (!RENDERERS.includes(value)) {
    throw controllerError("invalidRenderer");
  }
  return value;
}
function validatePixelAspect(value) {
  withControllerError("invalidPixelAspect", () => pixelAspectValue(value));
  return value;
}
function validateAspectCorrection(value) {
  if (typeof value !== "boolean") {
    throw controllerError("invalidAspectCorrection");
  }
  return value;
}
function validateDeviceScale(value) {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw controllerError("invalidDeviceScale");
  }
  return value;
}
function validatePhaseDuration(value) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 1) {
    throw controllerError("invalidPhaseDuration");
  }
  return value;
}
function snapshotMapping(mapping) {
  if (mapping === void 0) {
    return void 0;
  }
  if (importValueKinds.get(mapping) === "mapping") {
    mapping = mapping.mappings;
  }
  if (!Array.isArray(mapping)) {
    throw controllerError("invalidMapping");
  }
  return withControllerError(
    "invalidMapping",
    () => mapping.map((m) => ({ sourceColor: ownColor(m.sourceColor), targetIndex: m.targetIndex }))
  );
}
function normalizeSourceOptions(options) {
  validateOptions(options, ["kind", "mapping", "signal", "limits", "diagnosticColorLimit"]);
  const { kind, signal, diagnosticColorLimit = 256 } = options;
  if (kind !== void 0 && !PICTURE_KINDS.includes(kind)) {
    throw controllerError("invalidOptions", { key: "kind" });
  }
  if (signal !== void 0 && (!signal || typeof signal.aborted !== "boolean" || typeof signal.addEventListener !== "function" || typeof signal.removeEventListener !== "function")) {
    throw controllerError("invalidSignal");
  }
  if (signal?.aborted) {
    throw controllerError("aborted");
  }
  validateLimits(1, 1, options.limits);
  if (!Number.isSafeInteger(diagnosticColorLimit) || diagnosticColorLimit < 16) {
    throw controllerError("invalidOptions", { key: "diagnosticColorLimit" });
  }
  return {
    kind,
    signal,
    mapping: snapshotMapping(options.mapping),
    limits: options.limits === void 0 ? void 0 : { ...options.limits },
    diagnosticColorLimit
  };
}
function rgbSource(picture, { mapping, limits }) {
  if (mapping !== void 0) {
    throw controllerError("invalidMapping", { reason: "notC64Art" });
  }
  const { width, height, straight, premultiplied } = pictureValues(picture);
  validateLimits(width, height, limits);
  return {
    kind: "still",
    pictureKind: "rgb",
    hasC64Colors: null,
    values: {},
    images: { intent: Object.freeze({ width, height, rgba: premultiplied }) },
    straight: Object.freeze({ width, height, rgba: straight }),
    frameKey: null,
    displayFrames: /* @__PURE__ */ new Map()
  };
}
function animationSource(animation, { mapping, limits }) {
  const { width, height } = animation;
  validateLimits(width, height, limits);
  let targets = null;
  if (animation.kind === "rgb") {
    if (mapping !== void 0) {
      throw controllerError("invalidMapping", { reason: "notC64Art" });
    }
  } else if (mapping !== void 0) {
    const state = createPaletteMappingState({ sourceColors: animationValues(animation).sourceColors, mappings: mapping });
    targets = new Map(state.mappings.map((m) => [colorKey(m.sourceColor), m.targetIndex]));
  }
  const frames = animation.frames.map(({ picture }) => {
    if (picture.kind === "rgb") {
      const { straight, premultiplied } = pictureValues(picture);
      return {
        values: {},
        images: { intent: Object.freeze({ width, height, rgba: premultiplied }) },
        straight: Object.freeze({ width, height, rgba: straight })
      };
    }
    const prepared = picture.preparedImport;
    const accepted = prepared.accept(
      targets ? prepared.sourceColors.map((sourceColor) => ({ sourceColor, targetIndex: targets.get(colorKey(sourceColor)) })) : void 0
    );
    return { values: { intent: accepted }, images: { intent: accepted.indexedImage } };
  });
  const durations = animation.frames.map((frame) => frame.durationMilliseconds);
  return {
    kind: "animation",
    pictureKind: animation.kind,
    hasC64Colors: animation.hasC64Colors,
    frames,
    durations,
    cycle: durations.reduce((sum, duration) => sum + duration, 0),
    iterations: animation.iterations,
    frameKey: null,
    displayFrames: /* @__PURE__ */ new Map()
  };
}
function shownAt(candidate, position) {
  return candidate.kind === "animation" ? candidate.frames[position] : candidate;
}
var ANIMATION_CACHE_BYTES = 134217728;
function displayFrameBytes(rendered) {
  return 4 * (rendered.width * rendered.height + (rendered.device ? rendered.device.width * rendered.device.height : 0));
}
async function acceptSource(input, { kind: pictureKind, mapping, limits, diagnosticColorLimit }, signal) {
  let kind = importValueKinds.get(input);
  let accepted, related = false;
  if (!["picture", "animation", "prepared", "accepted", "relatedAccepted", "relatedPrepared"].includes(kind)) {
    if (kind === "decoded" || input && typeof input === "object" && "rgba" in input) {
      input = withControllerError("invalidInput", () => preparePicture(input, { kind: pictureKind, limits, diagnosticColorLimit }));
    } else if (typeof Blob !== "undefined" && input instanceof Blob || input instanceof Uint8Array || input instanceof ArrayBuffer) {
      input = await prepareImageFile(input, { kind: pictureKind, signal, limits, diagnosticColorLimit });
    } else {
      throw controllerError("invalidInput");
    }
    kind = importValueKinds.get(input);
  } else if (pictureKind !== void 0 && pictureKind !== (["picture", "animation"].includes(kind) ? input.kind : "c64")) {
    throw controllerError("invalidOptions", { key: "kind", reason: "preparedAsOtherKind" });
  }
  if (kind === "animation") {
    if (input.frames.length > 1) {
      return animationSource(input, { mapping, limits });
    }
    input = input.frames[0].picture;
    kind = "picture";
  }
  if (kind === "picture") {
    if (input.kind === "rgb") {
      return rgbSource(input, { mapping, limits });
    }
    input = input.preparedImport;
    kind = "prepared";
  }
  if (kind === "accepted" || kind === "relatedAccepted") {
    if (mapping !== void 0) {
      throw controllerError("invalidMapping", { reason: "acceptedInputAlreadyMapped" });
    }
    accepted = input;
    related = kind === "relatedAccepted";
  } else if (kind === "relatedPrepared") {
    const state = mapping === void 0 ? void 0 : createPaletteMappingState({ sourceColors: input.intent.sourceColors, mappings: mapping });
    accepted = input.accept(state);
    related = true;
  } else {
    accepted = input.accept(mapping);
  }
  const values = related ? { intent: accepted.intent, phaseA: accepted.phaseA, phaseB: accepted.phaseB } : { intent: accepted };
  const images = {};
  for (const [key, value] of Object.entries(values)) {
    const image = value.indexedImage;
    validateLimits(image.width, image.height, limits);
    images[key] = image;
  }
  return {
    kind: related ? "related" : "still",
    pictureKind: "c64",
    hasC64Colors: Object.values(values).every((value) => hasC64Colors(value.preparedImport)),
    values,
    images,
    frameKey: null,
    displayFrames: /* @__PURE__ */ new Map()
  };
}
function createDisplayController(options = {}) {
  validateOptions(options, [
    "canvas",
    "settings",
    "output",
    "mode",
    "aspectCorrection",
    "playing",
    "phaseDurationMilliseconds",
    "deviceScale",
    "webgl",
    "renderer",
    "pixelAspect"
  ]);
  let settings = withControllerError("invalidSettings", () => normalizeDisplaySettings(options.settings));
  let renderer3 = validateRenderer(options.renderer === void 0 ? DEFAULT_RENDERER : options.renderer);
  let pixelAspect = validatePixelAspect(options.pixelAspect === void 0 ? DEFAULT_PIXEL_ASPECT : options.pixelAspect);
  let output = validateOutput2(options.output === void 0 ? DEFAULT_OUTPUT : options.output);
  let mode = validateMode(options.mode === void 0 ? "display" : options.mode);
  let aspectCorrection = validateAspectCorrection(
    options.aspectCorrection === void 0 ? true : options.aspectCorrection
  );
  let playing = options.playing === void 0 ? true : options.playing;
  if (typeof playing !== "boolean") {
    throw controllerError("invalidPlaying");
  }
  let phaseDurationMilliseconds = validatePhaseDuration(
    options.phaseDurationMilliseconds === void 0 ? 20 : options.phaseDurationMilliseconds
  );
  let deviceScale = validateDeviceScale(options.deviceScale === void 0 ? 1 : options.deviceScale);
  const webgl = options.webgl === void 0 ? true : options.webgl;
  if (typeof webgl !== "boolean") {
    throw controllerError("invalidOptions", { key: "webgl" });
  }
  if (typeof document === "undefined" || !document.createElement) {
    throw controllerError("browserUnavailable");
  }
  const canvas = options.canvas === void 0 ? document.createElement("canvas") : options.canvas;
  const Canvas = canvas?.ownerDocument?.defaultView?.HTMLCanvasElement;
  if (!Canvas || !(canvas instanceof Canvas)) {
    throw controllerError("invalidCanvas");
  }
  const context = withControllerError(
    "contextUnavailable",
    () => canvas.getContext("2d", { willReadFrequently: false })
  );
  if (!context) {
    throw controllerError("contextUnavailable");
  }
  const clock = canvas.ownerDocument.defaultView;
  if (!clock?.requestAnimationFrame || !clock.cancelAnimationFrame) {
    throw controllerError("browserUnavailable");
  }
  const events = new EventTarget();
  let source = null, frame = null, accelerated = false, phase = "phaseA", disposed = false;
  let frameIndex = 0, plays = 0, ended = false;
  let revision = 0, pending = null, animation = null, epoch = 0;
  const requireActive = () => {
    if (disposed) {
      throw controllerError("disposed");
    }
  };
  const shouldAnimate = () => !disposed && playing && (source?.kind === "related" && mode === "display" || source?.kind === "animation" && !ended);
  const position = () => source?.kind === "animation" ? frameIndex : phase;
  const state = () => Object.freeze({
    hasImage: source !== null,
    sourceKind: source?.kind ?? null,
    pictureKind: source?.pictureKind ?? null,
    hasC64Colors: source?.hasC64Colors ?? null,
    renderer: renderer3,
    activeRenderer: source ? activeRenderer(renderer3, source.pictureKind) : null,
    pixelAspect,
    activePixelAspect: source ? activePixelAspect(pixelAspect, source.pictureKind) : null,
    settings,
    output,
    mode,
    aspectCorrection,
    playing,
    phase: source?.kind === "related" && mode === "display" ? phase : null,
    phaseDurationMilliseconds,
    frameIndex: source?.kind === "animation" ? frameIndex : null,
    frameCount: source?.kind === "animation" ? source.frames.length : null,
    ended: source?.kind === "animation" ? ended : null,
    loading: pending !== null,
    animating: animation !== null,
    accelerated,
    disposed
  });
  function emit(type, detail = {}) {
    events.dispatchEvent(
      new CustomEvent(type, { detail: Object.freeze({ ...detail, state: state() }) })
    );
  }
  function cancelLoop() {
    if (animation !== null) {
      clock.cancelAnimationFrame(animation);
    }
    animation = null;
  }
  function scheduleLoop() {
    if (shouldAnimate() && animation === null) {
      animation = clock.requestAnimationFrame(advancePlayback);
    }
  }
  function restartLoop() {
    cancelLoop();
    epoch = clock.performance.now();
    scheduleLoop();
  }
  const parameters = () => ({ settings, output, mode, aspectCorrection, deviceScale, renderer: renderer3, pixelAspect });
  const pixelAspectOf = (candidate, next) => pixelAspectValue(next.pixelAspect, candidate?.pictureKind);
  function drawingDeviceScale({ width, height }, next) {
    if (next.deviceScale === 1) {
      return 1;
    }
    const limits = DEFAULT_IMPORT_LIMITS;
    const deviceWidth = width * next.deviceScale, deviceHeight = height * next.deviceScale;
    return deviceWidth <= limits.maximumDimension && deviceHeight <= limits.maximumDimension && deviceWidth * deviceHeight <= limits.maximumPixelCount ? next.deviceScale : 1;
  }
  function windowSize2(candidate, image, next) {
    const geometry2 = outputGeometry(next.output, image, next.aspectCorrection, pixelAspectOf(candidate, next));
    validateDimensions2(geometry2.width, geometry2.height);
    return geometry2;
  }
  function renderPixelMode(candidate, next, at) {
    const shown = shownAt(candidate, at);
    const image = shown.images.intent;
    const { width, height } = windowSize2(candidate, image, next);
    const drawing = activeRenderer(next.renderer, candidate.pictureKind);
    if (candidate.pictureKind === "rgb") {
      const adjust = drawing === "crt-geom-deluxe" ? colorAdjustment(crtGeomDeluxeSettings(next.settings)) : null;
      return renderRGBPixels(shown.straight, { width, height, adjust });
    }
    return renderPixels(image, {
      palette: displayPalette(next.settings, drawing),
      width,
      height,
      transparentPixels: shown.values.intent.transparentPixelMask
    });
  }
  function renderDisplayMode(candidate, image, next) {
    const pictureAspect = pixelAspectOf(candidate, next);
    const geometry2 = windowSize2(candidate, image, next);
    const drawingScale = drawingDeviceScale(geometry2, next);
    if (activeRenderer(next.renderer, candidate.pictureKind) === "crt-geom-deluxe") {
      const options3 = {
        settings: crtGeomDeluxeSettings(next.settings),
        width: geometry2.width,
        height: geometry2.height,
        deviceScale: drawingScale
      };
      return webgl && renderCRTGeomDeluxeWebGLDisplay(image, options3) || renderCRTGeomDeluxeDisplay(image, options3);
    }
    const options2 = {
      settings: viceSettings(next.settings),
      chipRevision: next.settings.chipRevision,
      output: next.output,
      aspectCorrection: next.aspectCorrection,
      deviceScale: drawingScale,
      pixelAspect: pictureAspect
    };
    return webgl && renderVICEAcceleratedDisplay(image, options2) || renderVICEDisplay(image, options2);
  }
  function outputKey(candidate, next) {
    const drawing = activeRenderer(next.renderer, candidate?.pictureKind);
    const relevant = drawing === "vice" ? { chipRevision: next.settings.chipRevision, ...viceSettings(next.settings) } : crtGeomDeluxeSettings(next.settings);
    return JSON.stringify([
      next.mode,
      next.output,
      next.aspectCorrection,
      drawing,
      relevant,
      pixelAspectOf(candidate, next),
      next.mode === "display" ? next.deviceScale : null
    ]);
  }
  function displayFrameKey(candidate, next) {
    return outputKey(candidate, { ...next, mode: "display" });
  }
  function renderFrame(candidate, next, at) {
    if (next.mode === "pixels") {
      return withControllerError("renderFailed", () => renderPixelMode(candidate, next, at));
    }
    const key = candidate.kind === "still" ? "intent" : at;
    const frameKey = displayFrameKey(candidate, next);
    const cache = candidate.displayFrames;
    if (candidate.frameKey === frameKey && cache.has(key)) {
      const cached = cache.get(key);
      cache.delete(key);
      cache.set(key, cached);
      return cached;
    }
    const image = candidate.kind === "related" ? candidate.images[key] : shownAt(candidate, at).images.intent;
    const rendered = withControllerError("renderFailed", () => renderDisplayMode(candidate, image, next));
    if (candidate.frameKey !== frameKey) {
      candidate.frameKey = frameKey;
      candidate.displayFrames = /* @__PURE__ */ new Map();
    }
    candidate.displayFrames.set(key, rendered);
    if (candidate.kind === "animation") {
      let bytes = 0;
      for (const cached of candidate.displayFrames.values()) {
        bytes += displayFrameBytes(cached);
      }
      for (const [oldest, cached] of candidate.displayFrames) {
        if (bytes <= ANIMATION_CACHE_BYTES || oldest === key) {
          break;
        }
        candidate.displayFrames.delete(oldest);
        bytes -= displayFrameBytes(cached);
      }
    }
    return rendered;
  }
  function commit(next) {
    const drawn = next.device ?? next;
    let pixels = null;
    if (!drawn.draw) {
      pixels = context.createImageData(drawn.width, drawn.height);
      pixels.data.set(drawn.rgba);
    }
    canvas.width = drawn.width;
    canvas.height = drawn.height;
    if (pixels) {
      context.putImageData(pixels, 0, 0);
      accelerated = false;
    } else {
      accelerated = drawn.draw(context);
    }
    frame = next;
  }
  function advancePhases(timestamp) {
    const elapsed = Math.max(0, timestamp - epoch), steps = Math.floor(elapsed / phaseDurationMilliseconds);
    if (steps > 0) {
      epoch += steps * phaseDurationMilliseconds;
    }
    if (steps % 2 === 1) {
      const nextPhase = phase === "phaseA" ? "phaseB" : "phaseA";
      const next = renderFrame(source, parameters(), nextPhase);
      commit(next);
      phase = nextPhase;
      scheduleLoop();
      emit("render", { reason: "phase" });
    } else {
      scheduleLoop();
    }
  }
  function advanceFrames(timestamp) {
    const { durations, cycle, iterations } = source;
    const last = durations.length - 1;
    let elapsed = Math.max(0, timestamp - epoch), index = frameIndex, completed = plays, finished = false;
    if (elapsed >= cycle) {
      const cycles = Math.min(Math.floor(elapsed / cycle), Math.max(0, iterations - 1 - completed));
      elapsed -= cycles * cycle;
      completed += cycles;
    }
    while (elapsed >= durations[index]) {
      if (index === last && completed + 1 >= iterations) {
        finished = true;
        break;
      }
      elapsed -= durations[index];
      index = index === last ? 0 : index + 1;
      if (index === 0) {
        completed++;
      }
    }
    const changed = index !== frameIndex;
    if (changed) {
      commit(renderFrame(source, parameters(), index));
    }
    frameIndex = index;
    plays = completed;
    epoch = timestamp - elapsed;
    if (finished) {
      ended = true;
    } else {
      scheduleLoop();
    }
    if (changed) {
      emit("render", { reason: "frame" });
    }
    if (finished) {
      emit("statechange");
    }
  }
  function advancePlayback(timestamp) {
    animation = null;
    if (!shouldAnimate()) {
      return;
    }
    try {
      if (source.kind === "animation") {
        advanceFrames(timestamp);
      } else {
        advancePhases(timestamp);
      }
    } catch (error) {
      playing = false;
      cancelLoop();
      emit("statechange");
      emit("error", {
        error: error instanceof C64ImportError ? error : controllerError("renderFailed", {}, error)
      });
    }
  }
  function requireCurrentRequest(request) {
    requireActive();
    if (request.id !== revision) {
      throw controllerError("superseded");
    }
    if (request.abort.signal.aborted) {
      throw controllerError("aborted");
    }
  }
  async function setImage(input, options2 = {}) {
    requireActive();
    const sourceParameters = normalizeSourceOptions(options2);
    const previous = pending;
    const request = { id: ++revision, abort: new AbortController() };
    pending = request;
    previous?.abort.abort();
    const abort = () => request.abort.abort();
    sourceParameters.signal?.addEventListener("abort", abort, { once: true });
    emit("statechange");
    try {
      requireCurrentRequest(request);
      const candidate = await acceptSource(input, sourceParameters, request.abort.signal);
      requireCurrentRequest(request);
      const next = renderFrame(candidate, parameters(), candidate.kind === "animation" ? 0 : "phaseA");
      requireCurrentRequest(request);
      commit(next);
      source = candidate;
      phase = "phaseA";
      frameIndex = 0;
      plays = 0;
      ended = false;
      pending = null;
      restartLoop();
      emit("render", { reason: "source" });
      emit("statechange");
      return canvas;
    } catch (error) {
      if (disposed) {
        throw controllerError("disposed");
      }
      if (request.id !== revision) {
        throw controllerError("superseded");
      }
      if (request.abort.signal.aborted) {
        throw controllerError("aborted");
      }
      throw error instanceof C64ImportError ? error : controllerError("renderFailed", {}, error);
    } finally {
      sourceParameters.signal?.removeEventListener("abort", abort);
      if (pending === request) {
        pending = null;
        emit("statechange");
      }
    }
  }
  const sameValues = (a, b) => Object.keys(a).every((key) => a[key] === b[key]);
  function changesOutput(next) {
    return outputKey(source, next) !== outputKey(source, parameters());
  }
  function applyParameters(changes, reason) {
    requireActive();
    const current = parameters();
    const next = { ...current, ...changes };
    if (Object.keys(next).every((key) => key === "settings" ? sameValues(settings, next.settings) : next[key] === current[key])) {
      return canvas;
    }
    const rendered = source && changesOutput(next) ? renderFrame(source, next, position()) : null;
    if (rendered) {
      withControllerError("renderFailed", () => commit(rendered));
    }
    const changedMode = mode !== next.mode;
    ({ settings, output, mode, aspectCorrection, deviceScale, renderer: renderer3, pixelAspect } = next);
    if (changedMode) {
      restartLoop();
    }
    if (rendered) {
      emit("render", { reason });
    }
    emit("statechange");
    return canvas;
  }
  function requirePatch(patch) {
    if (!patch || typeof patch !== "object" || Array.isArray(patch)) {
      throw controllerError("invalidSettings");
    }
    return patch;
  }
  function updateSettings(patch) {
    requireActive();
    requirePatch(patch);
    const next = withControllerError(
      "invalidSettings",
      () => normalizeDisplaySettings({ ...settings, ...patch })
    );
    return applyParameters({ settings: next }, "settings");
  }
  function replaceSettings(value = {}) {
    requireActive();
    requirePatch(value);
    const next = withControllerError("invalidSettings", () => normalizeDisplaySettings(value));
    return applyParameters({ settings: next }, "settings");
  }
  function resetSettings() {
    requireActive();
    return applyParameters({ settings: normalizeDisplaySettings() }, "settings");
  }
  function setOutput(value) {
    requireActive();
    return applyParameters({ output: validateOutput2(value) }, "output");
  }
  function setMode(value) {
    requireActive();
    return applyParameters({ mode: validateMode(value) }, "mode");
  }
  function setDeviceScale(value) {
    requireActive();
    return applyParameters({ deviceScale: validateDeviceScale(value) }, "devicePixelRatio");
  }
  function setRenderer(value) {
    requireActive();
    return applyParameters({ renderer: validateRenderer(value) }, "renderer");
  }
  function setPixelAspect(value) {
    requireActive();
    return applyParameters({ pixelAspect: validatePixelAspect(value) }, "pixelAspect");
  }
  function setAspectCorrection(value) {
    requireActive();
    return applyParameters(
      { aspectCorrection: validateAspectCorrection(value) },
      "aspectCorrection"
    );
  }
  function play() {
    requireActive();
    if (source?.kind === "animation" && ended) {
      const rendered = renderFrame(source, parameters(), 0);
      withControllerError("renderFailed", () => commit(rendered));
      frameIndex = 0;
      plays = 0;
      ended = false;
      playing = true;
      restartLoop();
      emit("render", { reason: "frame" });
      emit("statechange");
    } else if (!playing) {
      playing = true;
      restartLoop();
      emit("statechange");
    }
  }
  function pause() {
    requireActive();
    if (playing) {
      playing = false;
      cancelLoop();
      emit("statechange");
    }
  }
  function setFrameIndex(value) {
    requireActive();
    if (source?.kind !== "animation") {
      throw controllerError("noAnimation");
    }
    const frameCount = source.frames.length;
    if (!Number.isSafeInteger(value) || value < 0 || value >= frameCount) {
      throw controllerError("invalidFrameIndex", { frameIndex: value, frameCount });
    }
    if (value === frameIndex && !ended) {
      return canvas;
    }
    const changed = value !== frameIndex;
    if (changed) {
      const rendered = renderFrame(source, parameters(), value);
      withControllerError("renderFailed", () => commit(rendered));
    }
    frameIndex = value;
    ended = false;
    restartLoop();
    if (changed) {
      emit("render", { reason: "frame" });
    }
    emit("statechange");
    return canvas;
  }
  function setPhaseDuration(value) {
    requireActive();
    phaseDurationMilliseconds = validatePhaseDuration(value);
    restartLoop();
    emit("statechange");
  }
  function readback() {
    requireActive();
    if (!frame) {
      throw controllerError("noImage");
    }
    return { width: frame.width, height: frame.height, rgba: new Uint8ClampedArray(frame.rgba) };
  }
  function dispose() {
    if (disposed) {
      return;
    }
    disposed = true;
    playing = false;
    revision++;
    pending?.abort.abort();
    pending = null;
    cancelLoop();
    source = null;
    frame = null;
    emit("statechange");
  }
  return Object.freeze({
    get canvas() {
      return canvas;
    },
    get state() {
      return state();
    },
    // The visible frame's size in CSS pixels, which readback and export report, or null without one. The canvas
    // holds more pixels when a Display frame is drawn at a device scale above one.
    get frameSize() {
      return frame ? { width: frame.width, height: frame.height } : null;
    },
    get sourceSize() {
      const image = source && shownAt(source, position()).images.intent;
      return image ? { width: image.width, height: image.height } : null;
    },
    // The visible image's own color for each of the 16 indices it is drawn with, or null for an index it does not
    // use; null without C64 art. A laced pair's phases and intent share one mapping, and so do an animation's frames,
    // so they agree on each index; an animation's palette covers every frame.
    get sourcePalette() {
      if (!source || source.pictureKind !== "c64") {
        return null;
      }
      const palette = Array(16).fill(null);
      const values = source.kind === "animation" ? source.frames.map((shown) => shown.values.intent) : Object.values(source.values);
      for (const value of values) {
        for (const { sourceColor, targetIndex } of value.acceptedMappings) {
          palette[targetIndex] ??= Uint8ClampedArray.of(sourceColor.r, sourceColor.g, sourceColor.b);
        }
      }
      return palette;
    },
    setImage,
    updateSettings,
    replaceSettings,
    resetSettings,
    setOutput,
    setMode,
    setAspectCorrection,
    setDeviceScale,
    setRenderer,
    setPixelAspect,
    play,
    pause,
    setFrameIndex,
    setPhaseDuration,
    readback,
    dispose,
    addEventListener: events.addEventListener.bind(events),
    removeEventListener: events.removeEventListener.bind(events)
  });
}

// src/crtdisplaykit.js
var version = true ? "0.4.0" : "source";
function importValueKind(value) {
  return importValueKinds.get(value);
}
export {
  C64ImportError,
  DEFAULT_CRT_GEOM_DELUXE_SETTINGS,
  DEFAULT_DISPLAY_SETTINGS,
  DEFAULT_OUTPUT,
  DEFAULT_PIXEL_ASPECT,
  DEFAULT_RENDERER,
  OUTPUTS,
  PIXEL_ASPECT_PRESETS,
  RENDERERS,
  activePixelAspect,
  activeRenderer,
  createDecodedRGBAImage,
  createDisplayController,
  displayPalette,
  evenColumnPhaseIndex,
  importValueKind,
  normalizeDisplaySettings,
  pixelAspectValue,
  prepareGIFAnimation,
  prepareImageFile,
  preparePNG,
  preparePNGPicture,
  preparePicture,
  prepareRelatedPhases,
  validateLimits,
  validateOutput,
  version
};
