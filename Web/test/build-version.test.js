import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdtemp, readFile, rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {test} from "node:test";
import {fileURLToPath} from "node:url";
import vm from "node:vm";

const root = fileURLToPath(new URL("../", import.meta.url));
const {version} = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
const banner = new RegExp(`^// <crt-monitor> ${version.replaceAll(".", "\\.")}( \\([0-9a-f]+(, modified)?\\))?$`);
const engineFirstLine = (await readFile(new URL("../vendor/crtdisplaykit.js", import.meta.url), "utf8")).split("\n", 1)[0];
const engineVersion = engineFirstLine.match(/^\/\/ CRTDisplayKit (\d+\.\d+\.\d+)/)?.[1];

test("the module bundle names its version and commit, then the engine's banner with VICE's and CRT-Geom Deluxe's credits", async () => {
  const lines = (await readFile(new URL("../dist/crt-monitor.js", import.meta.url), "utf8")).split("\n");
  assert.match(lines[0], banner);
  assert.equal(lines[1], engineFirstLine);
  assert.match(lines[2], /^\/\/ Renderer reproducing VICE 3\.10's VIC-II PAL CRT emulation, https:\/\/vice-emu\.sourceforge\.io\/$/);
  assert.match(lines[3], /^\/\/ WebGL 2 adaptation of MAME 0\.289's CRT-Geom Deluxe shaders, GPL-2\.0-or-later, https:\/\/github\.com\/mamedev\/mame$/);
  assert.equal(lines[4], "// Copyright (C) 2010-2012 cgwg, Themaister and DOLLS (vertex shader)");
  assert.equal(lines[5], "// Copyright (C) 2010-2016 cgwg, Themaister and DOLLS (fragment shader)");
  assert.doesNotMatch(lines[6], /^\/\/ /);
});

test("a classic-script bundle registers the element and reports its version and the engine's", async () => {
  const directory = await mkdtemp(join(tmpdir(), "crt-monitor-iife-"));
  try {
    const outfile = join(directory, "crt-monitor.js");
    execFileSync(process.execPath, ["scripts/build.mjs", "--format=iife", `--outfile=${outfile}`], {cwd: root});
    const source = await readFile(outfile, "utf8");
    assert.match(source.split("\n")[0], banner);
    assert.doesNotMatch(source, /\bexport\s*\{/);
    assert.doesNotMatch(source, /__CRT_MONITOR_VERSION__|__CRT_DISPLAYKIT_VERSION__/);

    const registry = new Map();
    const context = vm.createContext({
      HTMLElement: class {},
      customElements: {get: name => registry.get(name), define: (name, element) => registry.set(name, element)}
    });
    vm.runInContext(source, context);
    assert.equal(registry.get("crt-monitor")?.version, version);
    assert.equal(registry.get("crt-monitor")?.crtDisplayKitVersion, engineVersion);
  } finally {
    await rm(directory, {recursive: true, force: true});
  }
});

test("build options are validated", () => {
  for (const argument of ["--format=cjs", "--format", "--outfile=", "--minify"]) {
    assert.throws(() => execFileSync(process.execPath, ["scripts/build.mjs", argument], {cwd: root, stdio: "pipe"}));
  }
});
