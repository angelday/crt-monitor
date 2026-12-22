import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdtemp, readFile, readdir, rm, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {test} from "node:test";
import {fileURLToPath} from "node:url";

const repository = new URL("../../", import.meta.url);
const {version} = JSON.parse(await readFile(new URL("Web/package.json", repository), "utf8"));

test("the snippets people copy load the current version's file", async () => {
  for (const page of ["README.md", "Web/README.md", "docs/index.html", "docs/examples/index.html"]) {
    const text = await readFile(new URL(page, repository), "utf8");
    const files = [...text.matchAll(/https:\/\/angelday\.github\.io\/crt-monitor\/assets\/(crt-monitor[^"&]*\.js)/g)];
    assert.notEqual(files.length, 0, page);
    for (const [, file] of files) assert.equal(file, `crt-monitor-${version}.js`, page);
  }
});

const zsh = spawnSync("zsh", ["-c", "true"]).status === 0;
test("a versioned file is built once, from a commit, under its own version", {skip: !zsh && "needs zsh"}, async () => {
  const script = fileURLToPath(new URL("Web/scripts/component.sh", repository));
  const directory = await mkdtemp(join(tmpdir(), "crt-monitor-versioned-"));
  const build = (file, ...options) => {
    const {status, stderr} = spawnSync("zsh", [script, "build", "esm", join(directory, file), ...options], {encoding: "utf8"});
    assert.equal(status, 1, stderr);
    return stderr;
  };
  try {
    assert.match(build("crt-monitor-999.0.0.js", "--require-committed"), /names 999\.0\.0/);
    assert.match(build(`crt-monitor-${version}.js`), /--require-committed/);
    assert.deepEqual(await readdir(directory), []);

    const published = join(directory, `crt-monitor-${version}.js`);
    await writeFile(published, "published");
    assert.match(build(`crt-monitor-${version}.js`, "--require-committed"), /already exists/);
    assert.equal(await readFile(published, "utf8"), "published");
  } finally {
    await rm(directory, {recursive: true, force: true});
  }
});
