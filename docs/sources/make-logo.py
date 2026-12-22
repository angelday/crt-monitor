# Draws the homepage's still logo, ../assets/crt-monitor-logo.png, from the User disk 2 big font sheet beside this
# script. ../assets/logo.js reads it and animates its colors and its tech-tech in the browser.
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
SHEET = HERE / "user-disk-2-big-font.png"
OUT = HERE.parent / "assets" / "crt-monitor-logo.png"

# The canonical C64 palette, CRTDisplayKit's CANONICAL_PALETTE, so input="c64" maps it exactly.
C64 = [0x000000, 0xffffff, 0xaf3c58, 0x7ef3d6, 0xaa40f5, 0x62d532, 0x2c3dec, 0xffff46,
       0xb7631e, 0x775300, 0xee7b95, 0x626262, 0x949494, 0xb7ff86, 0x7385ff, 0xcdcdcd]
BLACK, ORANGE, BROWN, LIGHT_RED = 0, 8, 9, 10

# The still logo's ramp, brightest first: the first of logo.js's RAMPS, and the font's own colors.
RAMP = (LIGHT_RED, ORANGE, BROWN)
# The sheet's colors, as ramp steps: 0 is the brightest. Its black stays black.
SHEET_STEPS = {(167, 111, 111): 0, (124, 85, 47): 1, (82, 62, 0): 2}

# Glyph boxes in the sheet: x, y, and width. Every glyph is 40 rows tall.
GLYPHS = {
    "C": (97, 43, 30), "I": (289, 43, 14),
    "M": (97, 91, 46), "N": (145, 91, 30), "O": (177, 91, 30), "R": (273, 91, 30),
    "T": (33, 139, 30),
}
TEXT = "CRT MONITOR"
GAP, SPACE, HEIGHT = 2, 14, 40
# Black around the letters, so VICE has a column past the last pixel.
MARGIN = 2
# More black on each side for the tech-tech to swing into: logo.js's WAVE.amplitude, which must not exceed it.
SWING_ROOM = 8


def main():
    sheet = Image.open(SHEET)
    if sheet.mode != "P":
        raise SystemExit(f"{SHEET.name} must be an indexed PNG")
    palette = sheet.getpalette()
    steps = {i: SHEET_STEPS.get(tuple(palette[3 * i:3 * i + 3])) for i in range(len(palette) // 3)}
    pixels = sheet.load()

    width = sum(SPACE if ch == " " else GLYPHS[ch][2] + GAP for ch in TEXT) - GAP
    side = MARGIN + SWING_ROOM
    logo = Image.new("P", (width + 2 * side, HEIGHT + 2 * MARGIN), BLACK)
    logo.putpalette([channel for color in C64 for channel in (color >> 16, (color >> 8) & 255, color & 255)])
    out = logo.load()
    x = side
    for ch in TEXT:
        if ch == " ":
            x += SPACE
            continue
        gx, gy, gw = GLYPHS[ch]
        for dy in range(HEIGHT):
            for dx in range(gw):
                step = steps[pixels[gx + dx, gy + dy]]
                if step is not None:
                    out[x + dx, MARGIN + dy] = RAMP[step]
        x += gw + GAP
    logo.save(OUT, optimize=True)
    print(f"{OUT.relative_to(HERE.parent)}  {logo.width}x{logo.height}")


main()
