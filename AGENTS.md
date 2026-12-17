# Repository Working Agreement

## Project context

This repository holds CRT Monitor, the Aseprite extension in `CRTMonitor/`, and CRT Monitor Native, the kit in `CRTMonitorNative/` that builds Aseprite with a live CRT view for that extension. Before changing behavior, read `README.md`, `CRTMonitor/src/README.md`, the extension's developer reference, and `CRTMonitorNative/README.md`. Keep them aligned with what is implemented.

Both render through CRTDisplayKit, an independent GPL-2.0-or-later repository, normally checked out beside this one at `../CRTDisplayKit`. The extension reaches it only through the `crtdisplaykit` helper it bundles; CRT Monitor Native compiles its C++ core into Aseprite. Changes CRTDisplayKit needs belong in that repository, under its own working agreement.

The extension works in any Aseprite and uses CRT Monitor Native only when `CRTMonitor.version` matches. Keep the helper's path complete: stock Aseprite, laced pictures, and documents with visible reference cels always use it, and Export always writes the helper's render.

## Documentation style

- The user may use shorthand such as DK, GE, or variations of those names. In responses and authored prose, use CRTDisplayKit or DisplayKit, and C64GE or C64 Graphics Explorer, rather than repeating that shorthand.
- Prefer the `→` arrow glyph for flows, menu paths, and mapping examples.
- Do not hard-wrap Markdown prose: a paragraph is one line. Code fences, tables, and list items keep their own line breaks.
- Documentation, code comments, and other non-user-facing strings use straight ASCII apostrophes and quotation marks.
- Use US spelling everywhere, including user-facing copy and the C64 palette names (`dark gray`, `gray`, `light gray`).
- Omit license and copyright headers from project-owned files. Keep third-party notices.

## Changelog

- Record release changes for both products in the Changelog section of `CRTMonitor/README.txt`. That file is plain text, so it uses no Markdown emphasis: write UI names and menu paths without `**`.
- Write each entry for someone deciding whether they care about the release: what they will notice, where they find it, and how it differs from before, in one to three sentences. Keep implementation detail and reasoning in code comments and the developer references.

## Versions

- CRT Monitor and CRT Monitor Native share one version number. `CRTMonitor/src/package.json` holds it, `extensionVersion` in `c64-crt-monitor.lua` and the guide's header and changelog repeat it, and `CRTMonitor/Tests/angelday-build.lua` checks that they agree.
- `CRTMonitor.version` is the Lua API's own number. Raise it only when the extension can no longer use an older CRT Monitor Native build or the other way around.
- `CRTMonitorNative/versions.env` pins Aseprite, Skia, and CRTDisplayKit. Change a pin only together with the files in `CRTMonitorNative/Aseprite/` that match it.

## CRT Monitor Native's sources

- `CRTMonitorNative/Aseprite/` holds only this project's text: new files, and `.insertions` files that add lines to Aseprite's files. Never copy Aseprite's own code into this repository, and never change or remove an Aseprite line; if a feature seems to need that, raise it with the user first.
- Edit Aseprite in `CRTMonitorNative/work/aseprite`, then run `CRTMonitorNative/record.sh` to take the changes into `Aseprite/`. Do not edit `.insertions` files by hand except for text inside an inserted line.
- Aseprite's license forbids distributing a built Aseprite. Never package, upload, or attach a built app; the kit stays source only.

## Verification boundary

- The user owns runtime testing. Do not open the Aseprite app or its windows, install extensions into the user's Aseprite, or perform manual UI testing unless explicitly asked. Headless runs with `aseprite -b` and a temporary `ASEPRITE_USER_FOLDER` are fine.
- Extension changes: run `luac -p CRTMonitor/src/*.lua` and every Lua test from the repository root, `for test in CRTMonitor/Tests/*.lua; do lua "$test" || break; done`. Keep the top-level local count `CRTMonitor/src/README.md` describes in mind.
- CRT Monitor Native changes: run `CRTMonitorNative/build.sh --probe` and `CRTMonitorNative/Tests/run-live-parity.sh`. Use `CRT_MONITOR_NATIVE_WORK` for a separate work folder when the user's own build should stay untouched.
- Never describe an interaction as working, fixed, or verified on the strength of a build or a headless run. Report what was checked, what failed or was unavailable, and the specific paths the user still needs to try in the app.

## Extension builds

- `Scripts/package-crt-monitor-release.sh` builds the packages from a CRTDisplayKit checkout at `../CRTDisplayKit`, or the one `CRTDISPLAYKIT_DIR` names, and signs the macOS helper with a Developer ID Application certificate. Run it only when the user asks for a build or release.
- Each public release zip carries the extension and its matching `*-source.zip` side by side; keep license notices and source instructions in the extension.
- The personal angelday edition is permanently macOS-only and used privately by the author, without distribution to other people. Its code and `CRTMonitor/src/ANGELDAY.md` are public with the rest of the repository; the built edition is not published. With `--angelday`, packaging writes only the installable extension, with license notices but no separate source ZIP or `SOURCE.txt` download notice. Never bundle the Windows or Linux helpers with `--angelday`.
- For the user's personal macOS tests, run `Scripts/package-crt-monitor-release.sh --angelday`. For Windows or Linux tests, build the standard release with both `--windows-helper=<crtdisplaykit-jobs.exe>` and `--linux-helper=<crtdisplaykit>` from the same CRTDisplayKit checkout. A standard macOS-only release runs the script without arguments.
- New personal features go behind the same flag: guard them with `angeldayFeatures`, mark their key bindings with `<!-- angelday -->`, and document them in `ANGELDAY.md`, not in the READMEs or the guide. Before a release, check that `CRTMonitor/src/README.md`, `CRTMonitor/README.txt`, and its changelog describe no angelday feature.

## Git ownership

- Do not stage, commit, amend, rebase, tag, push, or open pull requests unless explicitly asked.
- Commit messages are a single line in Conventional Commit format with a lowercase scope, such as `feat(native): ...` or `fix(monitor): ...`. No body and no co-author trailer.
- Before proposing a commit message, inspect the full uncommitted state, including untracked files, and cover all related pending work. Preserve unrelated changes.
