# Repository Working Agreement

## Project context

This repository holds every product built on CRTDisplayKit:

- CRT Monitor, the Aseprite extension, in `Aseprite/Extension/`, and CRT Monitor Native, the kit in `Aseprite/Native/` that builds Aseprite with a live CRT view for that extension.
- `<crt-monitor>`, the web component, in `Web/`.
- CRT Monitor for Safari, the browser extension and the Mac app that carries it, in `Browser/`. Its web extension files in `Browser/WebExtension/` are browser-neutral; anything only one browser uses goes in that browser's folder, such as `Browser/Safari/`.

Before changing behavior, read `README.md` and the product's own references: `Aseprite/Extension/src/README.md` and `Aseprite/Native/README.md` for Aseprite, `Web/README.md` for the element, and `Browser/README.md` for the browser extension. Keep them aligned with what is implemented. Do not add session logs, story plans, or dated completion reports to permanent documentation.

Everything renders through CRTDisplayKit, an independent GPL-2.0-or-later repository, normally checked out beside this one at `../CRTDisplayKit`. It owns the renderers, shaders, import and color mapping, palettes, settings defaults, the C++ core, the CLI, and the JavaScript engine; this repository owns the products' UI, lifecycle, and packaging. Changes the engine needs belong in CRTDisplayKit, under its own working agreement, never in a product's copy of it. Each product reaches the engine one way:

- The Aseprite extension runs the `crtdisplaykit` helper it bundles; CRT Monitor Native compiles the C++ core into Aseprite at the commit `Aseprite/Native/versions.env` pins.
- `<crt-monitor>` imports the engine from `Web/vendor/crtdisplaykit.js`, CRTDisplayKit's JavaScript engine as its own build writes it. Update that copy only with `Web/scripts/engine.sh build`, never by hand, and only from committed CRTDisplayKit changes when the copy is going to be committed (`--require-committed`).
- The browser extension carries `<crt-monitor>` as a classic script, `Browser/WebExtension/crt-monitor.js`, which `Browser/Scripts/vendor-component.sh` builds from `Web/`. Never edit it by hand.

The Aseprite extension works in any Aseprite and uses CRT Monitor Native only when `CRTMonitor.version` matches. Keep the helper's path complete: stock Aseprite and laced pictures always use it, and Export always writes the helper's render.

The browser extension shows C64 art only: `display.js` leaves a picture alone when the element reads it as anything other than C64 art. Other apps reach it only through the generic `crtmonitor-inspect` URL scheme and the `CRTMonitorInspectorName` key an app declares; keep that hook generic.

## Direction

- CRT Monitor for Chrome goes in `Browser/Chrome/`, as `Browser/README.md` describes, using `Browser/WebExtension/` as it is.
- A website for the products may follow; it would live here too.
- `<crt-monitor>` follows the engine: when CRTDisplayKit's JavaScript engine changes, rebuild `Web/vendor/` with `engine.sh`, then rebuild the browser extension's copy.

## Documentation style

- The user may use shorthand such as DK, GE, or variations of those names. In responses and authored prose, use CRTDisplayKit or DisplayKit, and C64GE or C64 Graphics Explorer, rather than repeating that shorthand.
- Prefer the `→` arrow glyph for flows, menu paths, and mapping examples.
- Do not hard-wrap Markdown prose: a paragraph is one line. Code fences, tables, and list items keep their own line breaks.
- Documentation, code comments, and other non-user-facing strings use straight ASCII apostrophes and quotation marks.
- Use US spelling everywhere, including user-facing copy and the C64 palette names (`dark gray`, `gray`, `light gray`).
- Omit license and copyright headers from project-owned files. Keep third-party notices, including VICE's and the MAME CRT-Geom Deluxe shaders' credits that travel in every engine banner.

## Changelogs

- Each product keeps its own release notes. The Aseprite products record theirs in the Changelog section of `Aseprite/Extension/README.txt`; CRT Monitor for Safari in `Browser/CHANGELOG.md`.
- `Aseprite/Extension/README.txt` is plain text, so it uses no Markdown emphasis: write UI names and menu paths without `**`.
- Write each entry for someone deciding whether they care about the release: what they will notice, where they find it, and how it differs from before, in one to three sentences. Keep implementation detail and reasoning in code comments and the developer references.

## Versions

- Each product has its own version, independent of the others and of CRTDisplayKit's. Change one only when the user asks.
- CRT Monitor and CRT Monitor Native share one version number. `Aseprite/Extension/src/package.json` holds it, `extensionVersion` in `c64-crt-monitor.lua` and the guide's header and changelog repeat it, and `Aseprite/Extension/Tests/angelday-build.lua` checks that they agree.
- `CRTMonitor.version` is the Aseprite Lua API's own number. Raise it only when the extension can no longer use an older CRT Monitor Native build or the other way around.
- `Aseprite/Native/versions.env` pins Aseprite, Skia, and CRTDisplayKit. Change a pin only together with the files in `Aseprite/Native/Aseprite/` that match it.
- `<crt-monitor>`'s version is in `Web/package.json`. Its registration contract, `static [REGISTRATION]` in `Web/src/crt-monitor.js`, rises only when two copies on one page could no longer share a registration.
- CRT Monitor for Safari's version is `MARKETING_VERSION` on both of its targets.

## CRT Monitor Native's sources

- `Aseprite/Native/Aseprite/` holds only this project's text: new files, and `.insertions` files that add lines to Aseprite's files. Never copy Aseprite's own code into this repository, and never change or remove an Aseprite line; if a feature seems to need that, raise it with the user first.
- Edit Aseprite in `Aseprite/Native/work/aseprite`, then run `Aseprite/Native/record.sh` to take the changes into `Aseprite/`. Do not edit `.insertions` files by hand except for text inside an inserted line.
- Aseprite's license forbids distributing a built Aseprite. Never package, upload, or attach a built app; the kit stays source only.

## Verification boundary

- The user owns runtime testing. Do not open the Aseprite app or its windows, install extensions into the user's Aseprite, launch CRT Monitor for Safari, enable its extension in Safari, or perform manual UI testing unless explicitly asked. Headless runs with `aseprite -b` and a temporary `ASEPRITE_USER_FOLDER`, and Playwright's own browsers, are fine.
- Aseprite extension changes: run `luac -p Aseprite/Extension/src/*.lua` and every Lua test from the repository root, `for test in Aseprite/Extension/Tests/*.lua; do lua "$test" || break; done`. Keep the top-level local count `Aseprite/Extension/src/README.md` describes in mind.
- CRT Monitor Native changes: run `Aseprite/Native/build.sh --probe` and `Aseprite/Native/Tests/run-live-parity.sh`. Use `CRT_MONITOR_NATIVE_WORK` for a separate work folder when the user's own build should stay untouched.
- `<crt-monitor>` changes: run `npm test --prefix Web` after `npm ci --prefix Web`, then the browser checks, which need the CRTDisplayKit checkout for their oracles and pinned vectors (`CRTDISPLAYKIT_DIR` names another):

  ```sh
  npm ci --prefix Web/Verification/Runner
  PLAYWRIGHT_BROWSERS_PATH=/tmp/crtdisplaykit-playwright-browsers npm run install:browsers --prefix Web/Verification/Runner
  PLAYWRIGHT_BROWSERS_PATH=/tmp/crtdisplaykit-playwright-browsers node Web/Verification/Runner/verify-component.mjs
  PLAYWRIGHT_BROWSERS_PATH=/tmp/crtdisplaykit-playwright-browsers node Web/Verification/Runner/verify-example.mjs
  ```

  Each writes `report.json` to its output folder, `/tmp/crt-monitor-component` and `/tmp/crt-monitor-example` unless given another. Do not widen a threshold or change a pinned vector to make a check pass; the vectors belong to CRTDisplayKit.
- Browser extension changes: run `Browser/Safari/Scripts/compile-check.sh`, which builds unsigned in its own derived data, then unregisters and deletes the build. Never install the extension or enable it in Safari.
- Never describe an interaction as working, fixed, or verified on the strength of a build or a headless run. Report what was checked, what failed or was unavailable, and the specific paths the user still needs to try.

## Builds and releases

- Run a release script only when the user asks for a build or release: `Aseprite/Scripts/package-release.sh` for the Aseprite extension, `Browser/Safari/Scripts/package-release.sh` for CRT Monitor for Safari.
- `Aseprite/Scripts/package-release.sh` builds the packages from a CRTDisplayKit checkout at `../CRTDisplayKit`, or the one `CRTDISPLAYKIT_DIR` names, and signs the macOS helper with a Developer ID Application certificate.
- Each public Aseprite release zip carries the extension and its matching `*-source.zip` side by side; keep license notices and source instructions in the extension.
- The personal angelday edition is permanently macOS-only and used privately by the author, without distribution to other people. Its code and `Aseprite/Extension/src/ANGELDAY.md` are public with the rest of the repository; the built edition is not published. With `--angelday`, packaging writes only the installable extension, with license notices but no separate source ZIP or `SOURCE.txt` download notice. Never bundle the Windows or Linux helpers with `--angelday`.
- For the user's personal macOS tests, run `Aseprite/Scripts/package-release.sh --angelday`. For Windows or Linux tests, build the standard release with both `--windows-helper=<crtdisplaykit-jobs.exe>` and `--linux-helper=<crtdisplaykit>` from the same CRTDisplayKit checkout. A standard macOS-only release runs the script without arguments.
- New personal features go behind the same flag: guard them with `angeldayFeatures`, mark their key bindings with `<!-- angelday -->`, and document them in `ANGELDAY.md`, not in the READMEs or the guide. Before a release, check that `Aseprite/Extension/src/README.md`, `Aseprite/Extension/README.txt`, and its changelog describe no angelday feature.
- Committed copies (`Web/vendor/crtdisplaykit.js`, `Browser/WebExtension/crt-monitor.js`) should match commits: commit the change they are built from first, then rebuild the copy and commit it.

## Git ownership

- Do not stage, commit, amend, rebase, tag, push, or open pull requests unless explicitly asked.
- Commit messages are a single line in Conventional Commit format with a lowercase scope, such as `feat(native): ...`, `fix(monitor): ...`, `feat(web): ...`, or `fix(safari): ...`. No body and no co-author trailer.
- Before proposing a commit message, inspect the full uncommitted state, including untracked files, and cover all related pending work. Preserve unrelated changes.
