// Bundle and minify <crt-monitor> with the CRTDisplayKit engine in vendor/ into dist/crt-monitor.js.
// Run with npm run build. Options:
//   --outfile=/absolute/path.js  keeps build output elsewhere
//   --format=esm|iife            esm (default) is the ES module; iife is a classic
//                                script that registers <crt-monitor> when it runs
//
// Every bundle starts with a banner. Its first line names the element's version and the commit it was built from,
// marked "modified" when the bundled sources had uncommitted changes, so a copy can always be traced back to its
// source. The engine's own banner follows: its version and commit, then the renderers' credits.
import {build} from "esbuild";
import {execFileSync} from "node:child_process";
import {readFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {resolve} from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const options = {outfile: resolve(root, "dist/crt-monitor.js"), format: "esm"};
for (const argument of process.argv.slice(2)) {
  const [name, value] = argument.split(/=(.*)/s, 2);
  if (name === "--outfile" && value) {
    options.outfile = resolve(value);
  } else if (name === "--format" && ["esm", "iife"].includes(value)) {
    options.format = value;
  } else {
    throw new Error("Usage: node scripts/build.mjs [--outfile=/absolute/path.js] [--format=esm|iife]");
  }
}

const {version} = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
// The engine's banner: the comment lines that open vendor/crtdisplaykit.js.
const engine = await readFile(new URL("../vendor/crtdisplaykit.js", import.meta.url), "utf8");
const engineBanner = engine.split("\n").filter((line, index, lines) =>
  lines.slice(0, index + 1).every(previous => previous.startsWith("// "))).join("\n");
if (!/^\/\/ CRTDisplayKit \d+\.\d+\.\d+/.test(engineBanner)) {
  throw new Error("vendor/crtdisplaykit.js has no CRTDisplayKit banner; update it with scripts/engine.sh build");
}

await build({
  absWorkingDir: root,
  entryPoints: ["src/crt-monitor.js"],
  outfile: options.outfile,
  bundle: true,
  minify: true,
  format: options.format,
  platform: "browser",
  target: "es2022",
  legalComments: "inline",
  define: {__CRT_MONITOR_VERSION__: JSON.stringify(version)},
  banner: {js: `// <crt-monitor> ${version}${revisionNote()}\n${engineBanner}`}
});

// " (abc1234)", " (abc1234, modified)", or nothing outside a git checkout.
function revisionNote() {
  const git = args => execFileSync("git", args, {cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"]}).trim();
  try {
    const commit = git(["rev-parse", "--short", "HEAD"]);
    const modified = git(["status", "--porcelain", "--", "src", "vendor", "package.json", "scripts"]) !== "";
    return modified ? ` (${commit}, modified)` : ` (${commit})`;
  } catch {
    return "";
  }
}
