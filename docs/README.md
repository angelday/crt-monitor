# CRT Monitor Website

A small static page describing the web component, the Aseprite extension, the browser extension, and CRTDisplayKit. The web section displays a sample with the actual `<crt-monitor>` component. Its fallback shows the original image when JavaScript is unavailable or the component cannot render it. The site needs no deployment build step. `examples/` holds the full web component examples and their artwork, published at `https://angelday.github.io/crt-monitor/examples/` and using the same generated component bundle and site stylesheet. Its comparisons show input and CRT output side by side. C64 palette examples use 150% presentation size; arcade, SNES, and Amiga examples display at 250% in linked draggable windows sized for 150%, with a table of supported pixel aspect presets. `examples/pan-images.js` handles this page-only presentation, using the component's artwork and canvas parts so its inspector stays accessible. Its still, interlaced, and animated C64 snippets sit above their Output headings; the remaining snippets follow their examples. Rendered examples use the component's built-in inspector instead of separate control forms.

Both pages use a dark gray background and light text in either color scheme. The homepage's title is a C64 logo in the canonical C64 palette that `<crt-monitor>` renders with VICE. `assets/scripts/logo.js` animates it in real time: it reads the still logo, `assets/logos/crt-monitor-logo.png`, fades it down and up through five three-color ramps, and for part of each loop slides its raster lines sideways in a tech-tech, handing each changed frame to the element's `image` property. The ramps, their timing, and the wave's start, end, swing, wavelength, and speed are constants at the top of the script. A two-pixel black margin surrounds the artwork, so VICE draws its last column cleanly. The frames the script draws have more black on each side, as wide as the wave's swing, to give the wave room; the script sets `--swing-room` to it, and the stylesheet lets it hang outside the text column. With reduced motion, or without the script, the element shows the still logo; the animation also stops while the logo is off screen. Its letters are the font from User disk 2 by MAD of Xentrix, 1992, credited in the footer. The headings on both pages are PNGs in the charset from Charsten by Grip of Onslaught, 2016, white on black in the canonical C64 palette. Like the logo, they have a two-pixel margin and are drawn by `<crt-monitor>` with VICE. They live in `assets/headlines/` for the homepage and `examples/headlines/` for the examples page, which loads nothing from outside `examples/` but the stylesheet and the component. Each `.headline` heading keeps its text in a visually hidden span, so screen readers, find, and the outline read the heading, and its `<crt-monitor>` is decorative (`alt=""`, `aria-hidden`), without an inspector, and drawn at its natural size: `2x` for `h2`, `3x` for the examples page's `h1`. The logo and the headlines use `mix-blend-mode: lighten`, so the page's gray shows through their black instead of a black box; the example artwork keeps its true blacks. The homepage uses `examples/129117.png`, Strikeforce by Prowler, 2014, and the examples page's C64 artwork example a different one, `examples/9987665.png`, Butterfly by Pal from A Fayre Glow, 2025, credited in its footer, so the two pages don't repeat a picture in `<crt-monitor>`. Butterfly also appears in the homepage's Aseprite screenshot, so the homepage's footer credits it too. All snippets load the component's versioned file from the project's published website, while the pages themselves load `assets/crt-monitor.js`, and assume their sample images are beside the consuming page. Keep the paragraphs under the homepage's artwork, the renderer credits, and the artwork, logo, and headline credits with the pages. The homepage's native integration section offers a prompt to paste into a coding agent, which only points the agent at `Aseprite/NATIVE-INTEGRATION.md` on `main`; the guide itself holds every instruction the agent needs. `assets/scripts/copy.js` shows its copy button, a glyph in the prompt's corner, only where the Clipboard API is available, and the prompt stays selectable without it. The Aseprite section shows `assets/screenshots/aseprite-crt-options.png`, a screenshot of the monitor with CRT options docked beside the picture, at the column's width. `assets/scripts/lightbox.js` opens an `a.lightbox`'s image in a modal `<dialog>`, at most at half its pixel width, the size a 2x capture had on screen, and smaller to fit the window. The page behind it doesn't scroll while it is open. Escape, its close button, or a click anywhere closes it. Without the script, the link opens the image itself. The extension's itch.io page shows the same screenshot and two more, kept beside it: `assets/screenshots/aseprite-clashes.png`, the editor and the monitor marking color clashes in a Last Ninja 3 picture, and `assets/screenshots/aseprite-export.png`, the Export window. The documents they show are in `sources/screenshots/`: `butterfly.aseprite` in the first, and `last_ninja_3.aseprite` in the other two, with its two clashing cells cleared for the Export window. When the extension's windows change, update all three and upload them to itch.io again. Window screenshots are cropped with an even margin of 72 pixels, and all are reduced with `pngquant --quality=85-100 --speed 1 --strip`, or left lossless when it can't reach that quality.

`assets/crt-monitor.js` is generated from committed web component sources; never edit it by hand. Rebuild after committed component or engine updates:

```sh
npm ci --prefix Web
Web/scripts/component.sh build esm docs/assets/crt-monitor.js --require-committed
Web/scripts/component.sh check docs/assets/crt-monitor.js
```

Other people's pages load `assets/crt-monitor-<version>.js`, one file for each version of the element. A published one never changes and is never deleted, so a page that names it keeps the same build. To publish a new version, raise it in `Web/package.json` and `Web/package-lock.json`, change the number in the snippets of the examples page, the repository's README, and `Web/README.md`, commit, and build its file beside the others:

```sh
Web/scripts/component.sh build esm docs/assets/crt-monitor-1.0.0.js --require-committed
```

The script builds a versioned file once: it refuses to write over one that exists, to use a number other than the element's version, or to build one from uncommitted changes. `npm test --prefix Web` checks that the snippets name the current version.

The generated banner carries the renderer notices. `assets/GPL-2.0.txt` is copied from `Licenses/GPL-2.0.txt`, and the page links to the source repository.

`assets/` holds what the homepage and the READMEs show, and `sources/` what those files are made from, in folders of the same names. The logos and the headings are each drawn from a font sheet by the scripts beside it, in `sources/logos/` and `sources/headlines/`. They need Python 3 with [Pillow](https://pypi.org/project/pillow/), and write the images in place:

```sh
python3 -m venv /tmp/crt-monitor-site
/tmp/crt-monitor-site/bin/pip install pillow
/tmp/crt-monitor-site/bin/python docs/sources/logos/make-logo.py
/tmp/crt-monitor-site/bin/python docs/sources/headlines/make-headlines.py
```

`make-logo.py` writes the still logo in the first of `logo.js`'s ramps, with the margin above; keep the page's fallback size in step with the image's. `make-headlines.py` lists every heading's lines; to add a heading, add it there, run the script, and give the page's heading the same text, its image, and the image's size, as the other headings have. Charsten has one case and no en dash, so a heading's letters draw in its lowercase and a dash stands for an en dash.

A README can't run `<crt-monitor>`, so this repository's and CRTDisplayKit's show pictures of their logos, on black in GitHub's dark theme and on white, with the ramps reversed, in its light theme. `make-logo.py` also writes the artwork of those, and `render-logos.mjs` draws it with VICE through the website's copy of the element, at `2x` on a ratio-2 display. It writes this repository's to `assets/logos/crt-monitor-logo-vice.png` and `assets/logos/crt-monitor-logo-vice-light.png`, and CRTDisplayKit's to `docs/` in the checkout beside this one, or the one `CRTDISPLAYKIT_DIR` names. The READMEs show them at half their pixel size, the width it prints. It uses the browser checks' Playwright:

```sh
npm ci --prefix Web/Verification/Runner
export PLAYWRIGHT_BROWSERS_PATH=/tmp/crtdisplaykit-playwright-browsers
npm run install:browsers --prefix Web/Verification/Runner
node docs/sources/logos/render-logos.mjs
```

The artwork comes from these sources, credited on the pages with the same links:

| Artwork | Credit | Source |
| --- | --- | --- |
| `sources/logos/user-disk-2-big-font.png`, the logos' font | User disk 2 by MAD of Xentrix, 1992 | [C64GFX image 9996915](https://c64gfx.com/image/9996915), from [CSDb release 129024](https://csdb.dk/release/?id=129024) |
| `sources/headlines/charsten.png`, the headings' charset | Charsten by Grip of Onslaught, 2016 | [CSDb release 151359](https://csdb.dk/release/?id=151359) |
| `examples/129117.png`, on the homepage | Strikeforce by Prowler, 2014 | [CSDb release 129117](https://csdb.dk/release/?id=129117) |
| `examples/9987665.png`, the examples page's C64 artwork, and `sources/screenshots/butterfly.aseprite`, in the homepage's screenshot | Butterfly by Pal, from A Fayre Glow, 2025 | [C64GFX image 9987665](https://c64gfx.com/image/9987665), from [CSDb release 257562](https://csdb.dk/release/?id=257562) |
| `examples/vice-screen-*.png`, the interlaced pair | DeeKay of Crest, from Deus Ex Machina by Crest and Oxyron, 2000 | [CSDb release 11585](https://csdb.dk/release/?id=11585) |

To preview, serve the repository root over HTTP and open `http://127.0.0.1:8765/docs/` or `http://127.0.0.1:8765/docs/examples/`:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

To publish after committing and pushing, choose **Settings → Pages → Build and deployment → Deploy from a branch**, select `main` and `/docs`, and save. The default project URL is `https://angelday.github.io/crt-monitor/`. See [GitHub's publishing instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
