# Draws the pages' headings, white on black, from the Charsten charset sheet beside this script: the homepage's into
# ../assets/headlines/ and the examples page's into ../examples/headlines/. Add a heading to HEADLINES, run this, and
# use the image in the page the way the other headings do.
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
SHEET = HERE / "charsten.png"
DOCS = HERE.parent

# The canonical C64 palette, CRTDisplayKit's CANONICAL_PALETTE, so input="c64" maps it exactly.
C64 = [0x000000, 0xffffff, 0xaf3c58, 0x7ef3d6, 0xaa40f5, 0x62d532, 0x2c3dec, 0xffff46,
       0xb7631e, 0x775300, 0xee7b95, 0x626262, 0x949494, 0xb7ff86, 0x7385ff, 0xcdcdcd]
BLACK, WHITE = 0, 1

# Charsten is a 1x2 charset: 8x16 cells, rows 24 pixels apart, in screen-code order. Its letters have one case, so a
# heading's text is looked up in lowercase; a dash stands for an en or em dash.
CELL_W, CELL_H, X0, Y0, PITCH, COL0 = 8, 16, 32, 78, 24, 12
ROWS = [
    "@abcdefghijklmno",
    "pqrstuvwxyz[£]\x1e\x1f",
    " !\"#$%&'()*+,-./",
    "0123456789:;<=>?",
]
# Black around the text, so VICE has a column past the last pixel, and between the lines of a heading.
MARGIN, LINE_GAP = 2, 4

# Each image and its lines. The page's heading keeps its own text for screen readers; keep the two alike.
HEADLINES = {
    "assets/headlines/web-component.png": ["Web component"],
    "assets/headlines/crt-monitor-for-aseprite.png": ["CRT Monitor for Aseprite"],
    "assets/headlines/native-integration.png": ["CRT Monitor for Aseprite -", "Native integration"],
    "assets/headlines/browser-extension.png": ["Browser extension"],
    "assets/headlines/built-on-crtdisplaykit.png": ["Built on CRTDisplayKit"],
    "examples/headlines/crt-monitor-web-component.png": ["CRT Monitor web component"],
    "examples/headlines/how-to-use.png": ["How to use"],
    "examples/headlines/c64-artwork.png": ["C64 artwork"],
    "examples/headlines/interlaced-c64-artwork.png": ["Interlaced C64 artwork"],
    "examples/headlines/animated-c64-artwork.png": ["Animated C64 artwork"],
    "examples/headlines/c64-palette-normalization.png": ["C64 palette normalization"],
    "examples/headlines/arcade-and-16-bit-artwork.png": ["Arcade and 16-bit artwork"],
}


def read_cells():
    pixels = Image.open(SHEET).load()
    cells = {}
    for row, chars in enumerate(ROWS):
        for col, ch in enumerate(chars):
            x, y = X0 + (COL0 + col) * CELL_W, Y0 + row * PITCH
            cells[ch] = [[bool(pixels[x + dx, y + dy]) for dx in range(CELL_W)] for dy in range(CELL_H)]
    return cells


def draw(cells, lines, path):
    width = max(len(line) for line in lines) * CELL_W + 2 * MARGIN
    height = len(lines) * CELL_H + (len(lines) - 1) * LINE_GAP + 2 * MARGIN
    image = Image.new("P", (width, height), BLACK)
    image.putpalette([channel for color in C64 for channel in (color >> 16, (color >> 8) & 255, color & 255)])
    out = image.load()
    for li, line in enumerate(lines):
        for ci, ch in enumerate(line):
            key = {"\u2013": "-", "\u2014": "-"}.get(ch, ch).lower()
            if key not in cells:
                raise SystemExit(f"{path.name}: Charsten has no {ch!r}")
            for dy, row in enumerate(cells[key]):
                for dx, lit in enumerate(row):
                    if lit:
                        out[MARGIN + ci * CELL_W + dx, MARGIN + li * (CELL_H + LINE_GAP) + dy] = WHITE
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, optimize=True)
    print(f"{path.relative_to(DOCS)}  {width}x{height}")


def main():
    cells = read_cells()
    for name, lines in HEADLINES.items():
        draw(cells, lines, DOCS / name)


main()
