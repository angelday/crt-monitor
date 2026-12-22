# CRT Monitor Website

A small static page describing the web component, the Aseprite extension, the browser extension, and CRTDisplayKit. The web section displays a sample with the actual `<crt-monitor>` component. Its fallback shows the original image when JavaScript is unavailable or the component cannot render it. The site needs no deployment build step. `examples/` holds the full web component examples and their artwork, published at `https://angelday.github.io/crt-monitor/examples/` and using the same generated component bundle and site stylesheet. Its comparisons show input and CRT output side by side. C64 palette examples use 150% presentation size; arcade, SNES, and Amiga examples display at 250% in linked draggable windows sized for 150%, with a table of supported pixel aspect presets. `examples/pan-images.js` handles this page-only presentation, using the component's artwork and canvas parts so its inspector stays accessible. Its still, interlaced, and animated C64 snippets sit above their Output headings; the remaining snippets follow their examples. Rendered examples use the component's built-in inspector instead of separate control forms.

Both pages use a dark gray background and light text in either color scheme. The homepage's title is `assets/crt-monitor-logo.gif`, an animated C64 logo in the canonical C64 palette that `<crt-monitor>` renders with VICE. A two-pixel black margin surrounds the artwork, so VICE draws its last column cleanly. The logo fades down and up through five three-color ramps. Its letters are the font from User disk 2 by MAD of Xentrix, 1992, credited in the footer. The headings on both pages are PNGs in the charset from Charsten by Grip of Onslaught, 2016, white on black in the canonical C64 palette. Like the logo, they have a two-pixel margin and are drawn by `<crt-monitor>` with VICE. They live in `assets/headlines/` for the homepage and `examples/headlines/` for the examples page, which loads nothing from outside `examples/` but the stylesheet and the component. Each `.headline` heading keeps its text in a visually hidden span, so screen readers, find, and the outline read the heading, and its `<crt-monitor>` is decorative (`alt=""`, `aria-hidden`), without an inspector, and drawn at its natural size: `2x` for `h2`, `3x` for the examples page's `h1`. The logo and the headlines use `mix-blend-mode: lighten`, so the page's gray shows through their black instead of a black box; the example artwork keeps its true blacks. The homepage uses the artwork from the C64 scene in `examples/129117.png`, also shown on the examples page. All snippets load the component from the project's published website and assume their sample images are beside the consuming page. Keep the caption, the renderer credits, and the logo and headline credits with the pages.

`assets/crt-monitor.js` is generated from committed web component sources; never edit it by hand. Rebuild after committed component or engine updates:

```sh
npm ci --prefix Web
Web/scripts/component.sh build esm docs/assets/crt-monitor.js --require-committed
Web/scripts/component.sh check docs/assets/crt-monitor.js
```

The generated banner carries the renderer notices. `assets/GPL-2.0.txt` is copied from `Licenses/GPL-2.0.txt`, and the page links to the source repository.

To preview, serve the repository root over HTTP and open `http://127.0.0.1:8765/docs/` or `http://127.0.0.1:8765/docs/examples/`:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

To publish after committing and pushing, choose **Settings → Pages → Build and deployment → Deploy from a branch**, select `main` and `/docs`, and save. The default project URL is `https://angelday.github.io/crt-monitor/`. See [GitHub's publishing instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
