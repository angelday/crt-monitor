# Draws the logos' C64 artwork from the User disk 2 big font sheet beside this script: the homepage's still logo,
# assets/logos/crt-monitor-logo.png, which assets/scripts/logo.js animates, and, beside this script, the rest of what
# render-logos.mjs draws with VICE for the READMEs of this repository and CRTDisplayKit.
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
SHEET = HERE / "user-disk-2-big-font.png"
DOCS = HERE.parents[1]

# The canonical C64 palette, CRTDisplayKit's CANONICAL_PALETTE, so input="c64" maps it exactly.
C64 = [0x000000, 0xffffff, 0xaf3c58, 0x7ef3d6, 0xaa40f5, 0x62d532, 0x2c3dec, 0xffff46,
       0xb7631e, 0x775300, 0xee7b95, 0x626262, 0x949494, 0xb7ff86, 0x7385ff, 0xcdcdcd]
(BLACK, WHITE, RED, CYAN, PURPLE, GREEN, BLUE, YELLOW,
 ORANGE, BROWN, LIGHT_RED, DARK_GRAY, GRAY, LIGHT_GREEN, LIGHT_BLUE, LIGHT_GRAY) = range(16)

# Each logo's background, and its parts with their ramps, from the top of the letters down. A ramp fades into the
# background: brightest first on black, darkest first on white. The still logo's is the first of logo.js's RAMPS, and
# the font's own colors.
LOGOS = {
    DOCS / "assets/logos/crt-monitor-logo.png": (BLACK, [("CRT MONITOR", (LIGHT_RED, ORANGE, BROWN))]),
    HERE / "crt-monitor-logo-light.png": (WHITE, [("CRT MONITOR", (BROWN, ORANGE, LIGHT_RED))]),
    HERE / "crtdisplaykit-logo.png": (BLACK, [
        ("CRT", (LIGHT_RED, ORANGE, BROWN)),
        ("DISPLAY", (LIGHT_GREEN, GREEN, BROWN)),
        ("KIT", (CYAN, LIGHT_BLUE, BLUE)),
    ]),
    HERE / "crtdisplaykit-logo-light.png": (WHITE, [
        ("CRT", (BROWN, ORANGE, LIGHT_RED)),
        ("DISPLAY", (DARK_GRAY, GREEN, LIGHT_GREEN)),
        ("KIT", (BLUE, LIGHT_BLUE, CYAN)),
    ]),
}
# The sheet's colors, as ramp steps from the top. Its black is the background.
SHEET_STEPS = {(167, 111, 111): 0, (124, 85, 47): 1, (82, 62, 0): 2}

# Glyph boxes in the sheet: x, y, and width. Every glyph is 40 rows tall.
GLYPHS = {
    "A": (33, 43, 30), "C": (97, 43, 30), "D": (129, 43, 30), "I": (289, 43, 14),
    "K": (33, 91, 30), "L": (65, 91, 30), "M": (97, 91, 46), "N": (145, 91, 30), "O": (177, 91, 30),
    "P": (209, 91, 30), "R": (273, 91, 30), "S": (305, 91, 30),
    "T": (33, 139, 30), "Y": (209, 139, 30),
}
GAP, SPACE, HEIGHT = 2, 14, 40
# Background around the letters, so VICE has a column past the last pixel.
MARGIN = 2


def draw(pixels, steps, background, parts):
    letters = [(ch, ramp) for text, ramp in parts for ch in text]
    width = sum(SPACE if ch == " " else GLYPHS[ch][2] + GAP for ch, _ in letters) - GAP
    logo = Image.new("P", (width + 2 * MARGIN, HEIGHT + 2 * MARGIN), background)
    logo.putpalette([channel for color in C64 for channel in (color >> 16, (color >> 8) & 255, color & 255)])
    out = logo.load()
    x = MARGIN
    for ch, ramp in letters:
        if ch == " ":
            x += SPACE
            continue
        gx, gy, gw = GLYPHS[ch]
        for dy in range(HEIGHT):
            for dx in range(gw):
                step = steps[pixels[gx + dx, gy + dy]]
                if step is not None:
                    out[x + dx, MARGIN + dy] = ramp[step]
        x += gw + GAP
    return logo


def main():
    sheet = Image.open(SHEET)
    if sheet.mode != "P":
        raise SystemExit(f"{SHEET.name} must be an indexed PNG")
    palette = sheet.getpalette()
    steps = {i: SHEET_STEPS.get(tuple(palette[3 * i:3 * i + 3])) for i in range(len(palette) // 3)}
    pixels = sheet.load()
    for path, (background, parts) in LOGOS.items():
        logo = draw(pixels, steps, background, parts)
        logo.save(path, optimize=True)
        print(f"{path.relative_to(DOCS)}  {logo.width}x{logo.height}")


main()
