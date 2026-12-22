// The homepage's logo, drawn in real time: its colors step through three-color C64 ramps, and now and then a tech-tech
// slides its raster lines sideways. Every frame is a plain picture that <crt-monitor> maps to the C64's palette and
// draws with VICE. Without this script, or with reduced motion, the element shows the still logo from its src.

// Colors of the canonical C64 palette.
const BLACK = 0x000000, CYAN = 0x7ef3d6, GREEN = 0x62d532, BLUE = 0x2c3dec, YELLOW = 0xffff46, ORANGE = 0xb7631e,
  BROWN = 0x775300, LIGHT_RED = 0xee7b95, DARK_GRAY = 0x626262, GRAY = 0x949494, LIGHT_GREEN = 0xb7ff86,
  LIGHT_BLUE = 0x7385ff, LIGHT_GRAY = 0xcdcdcd;

// Brightest first. The still logo is drawn in the first ramp.
const RAMPS = [
  [LIGHT_RED, ORANGE, BROWN],
  [CYAN, LIGHT_BLUE, BLUE],
  [LIGHT_GREEN, GREEN, DARK_GRAY],
  [LIGHT_GRAY, GRAY, DARK_GRAY],
  [YELLOW, LIGHT_RED, BLUE],
];

// Times are in milliseconds.
const HOLD = 2000; // a ramp at full brightness
const STEP = 60; // each step of a fade
const DARK = 200; // black between two ramps
const CYCLE = HOLD + 4 * STEP + DARK;
const LOOP = RAMPS.length * CYCLE;

const WAVE = {
  start: CYCLE + 500, // half a second after the first ramp has given way to the second
  end: 3 * CYCLE + 1500, // during the fourth ramp
  easeIn: 1400,
  easeOut: 1200,
  amplitude: 8, // C64 pixels to either side
  wavelength: 52, // raster lines
  period: 1000, // the time the wave takes to move down one wavelength
};

// The ramp at a time, and how many steps it has faded: 0 is full brightness, 3 is black.
function colorsAt(time) {
  const index = Math.floor(time / CYCLE);
  const fading = time - index * CYCLE - HOLD;
  if (fading < 0) return { ramp: index, level: 0 };
  if (fading < 2 * STEP) return { ramp: index, level: 1 + Math.floor(fading / STEP) };
  if (fading < 2 * STEP + DARK) return { ramp: index, level: 3 };
  return { ramp: (index + 1) % RAMPS.length, level: 2 - Math.floor((fading - 2 * STEP - DARK) / STEP) };
}

const smooth = value => {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
};

// How far each raster line slides at a time, in whole pixels.
function offsetsAt(time, height) {
  const { start, end, easeIn, easeOut, amplitude, wavelength, period } = WAVE;
  const swing = amplitude * smooth((time - start) / easeIn) * smooth((end - time) / easeOut);
  return Array.from({ length: height }, (_, y) =>
    Math.round(swing * Math.sin(2 * Math.PI * (y / wavelength - (time - start) / period))));
}

// The still logo as steps down a ramp: 0 is its brightest color and 3 is black. Matching the nearest color tolerates
// the noise some browsers add to canvas pixels.
async function readLogo(url) {
  const image = new Image();
  image.src = url;
  await image.decode();
  const { naturalWidth: width, naturalHeight: height } = image;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(image, 0, 0);
  const { data } = context.getImageData(0, 0, width, height);
  const colors = [...RAMPS[0], BLACK].map(color => [color >> 16, (color >> 8) & 255, color & 255]);
  const steps = new Uint8Array(width * height);
  for (let i = 0; i < steps.length; i++) {
    const distances = colors.map(color => color.reduce((sum, value, c) => sum + (value - data[4 * i + c]) ** 2, 0));
    steps[i] = distances.indexOf(Math.min(...distances));
  }
  return { width, height, steps };
}

// A frame is wider than the still logo: it has black on both sides for the tech-tech to swing into.
function drawFrame({ width: logoWidth, height, steps }, { ramp, level }, offsets) {
  const room = WAVE.amplitude;
  const width = logoWidth + 2 * room;
  const colors = [...RAMPS[ramp], BLACK];
  const rgba = new Uint8ClampedArray(4 * width * height);
  for (let y = 0, o = 0; y < height; y++) {
    for (let x = 0; x < width; x++, o += 4) {
      const from = x - room - offsets[y];
      const step = from >= 0 && from < logoWidth ? steps[y * logoWidth + from] : 3;
      const color = colors[Math.min(3, step + level)];
      rgba[o] = color >> 16;
      rgba[o + 1] = (color >> 8) & 255;
      rgba[o + 2] = color & 255;
      rgba[o + 3] = 255;
    }
  }
  return { width, height, rgba };
}

async function animate(element) {
  const src = element.src;
  const [logo] = await Promise.all([readLogo(src), element.ready]);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let visible = true, request = null, start = null, shown = "";

  // The stylesheet hangs a frame's black sides outside the text column, so the letters stay where the still logo has
  // them. The render event comes as the canvas changes, so the picture and its place change together.
  element.addEventListener("render", ({ detail }) => {
    if (detail.reason !== "source") return;
    element.style.setProperty("--swing-room", element.src ? 0 : WAVE.amplitude / logo.width);
  });

  const draw = now => {
    request = requestAnimationFrame(draw);
    start ??= now;
    const time = (now - start) % LOOP;
    const colors = colorsAt(time);
    const offsets = offsetsAt(time, logo.height);
    // Most of the time nothing moves, so there is nothing to draw.
    const key = [colors.ramp, colors.level, ...offsets].join();
    if (key !== shown) {
      shown = key;
      element.image = drawFrame(logo, colors, offsets);
    }
  };

  // Runs only while the logo is on screen; the browser stops it in a hidden tab.
  const update = () => {
    if (request !== null) cancelAnimationFrame(request);
    request = null;
    if (reducedMotion.matches) {
      if (start !== null) element.src = src;
      start = null;
      shown = "";
    } else if (visible) {
      request = requestAnimationFrame(draw);
    }
  };
  reducedMotion.addEventListener("change", update);
  new IntersectionObserver(entries => {
    visible = entries.at(-1).isIntersecting;
    update();
  }).observe(element);
}

// The still logo stays when it can't be read or drawn.
animate(document.querySelector("#logo")).catch(error => console.warn("The logo stays still:", error));
