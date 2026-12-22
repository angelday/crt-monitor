#!/bin/zsh
set -euo pipefail

# Updates and checks Web/vendor/crtdisplaykit.js, the copy of the CRTDisplayKit
# JavaScript engine that <crt-monitor> is built with.
#
#   engine.sh build [--require-committed]
#   engine.sh check
#
# Both use the CRTDisplayKit checkout beside this repository, ../CRTDisplayKit,
# or the one CRTDISPLAYKIT_DIR names.
#
# build runs that checkout's JavaScript/scripts/build.mjs into vendor/, so the
# copy is built with the engine's own options. Its first line is the engine's
# banner, which names the version and commit the copy was built from:
#
#   // CRTDisplayKit 0.4.0 (a1354a0)
#   // CRTDisplayKit 0.4.0 (a1354a0, modified)   built from uncommitted changes
#
# --require-committed refuses to build from uncommitted engine changes, so the
# copy matches a commit of CRTDisplayKit.
#
# check compares the copy's banner with the checkout and prints a "warning:"
# line for each way the copy differs from it. It always exits 0.

script_name="${0:t}"
web="${0:A:h:h}"
repository="${web:h}"
displaykit="${CRTDISPLAYKIT_DIR:-${repository:h}/CRTDisplayKit}"
displaykit="${displaykit:A}"
javascript="$displaykit/JavaScript"
copy="$web/vendor/crtdisplaykit.js"
# Everything the engine bundle is built from, relative to the CRTDisplayKit checkout.
bundle_inputs=(JavaScript/src JavaScript/package.json JavaScript/scripts)

usage() {
  print -u2 "usage: $script_name build [--require-committed]"
  print -u2 "       $script_name check"
  exit 2
}

# Sets version, commit and modified from the copy's banner; returns 1 without one.
read_banner() {
  local line
  line="$(sed -n 1p "$1" 2>/dev/null)" || return 1
  if [[ "$line" =~ '^// CRTDisplayKit ([0-9]+\.[0-9]+\.[0-9]+) \(([0-9a-f]+)(, modified)?\)$' ]]; then
    version="${match[1]}"
    commit="${match[2]}"
    modified="${match[3]:+yes}"
    return 0
  fi
  return 1
}

uncommitted_inputs() {
  [[ -n "$(git -C "$displaykit" status --porcelain -- "${bundle_inputs[@]}")" ]]
}

[[ -f "$javascript/scripts/build.mjs" ]] || {
  print -u2 "No CRTDisplayKit checkout at $displaykit; clone it beside this repository or set CRTDISPLAYKIT_DIR."
  exit 1
}

command="${1:-}"
case "$command" in
  build)
    [[ $# -le 2 ]] || usage
    if [[ $# -eq 2 ]]; then
      [[ "$2" == --require-committed ]] || usage
      if uncommitted_inputs; then
        print -u2 "CRTDisplayKit has uncommitted engine changes; commit them first so the copy matches a commit:"
        git -C "$displaykit" status --short -- "${bundle_inputs[@]}" >&2
        exit 1
      fi
    fi
    if [[ ! -d "$javascript/node_modules/esbuild" ]]; then
      print -u2 "esbuild is missing in CRTDisplayKit; install its JavaScript dependencies first:"
      print -u2 "  npm ci --prefix \"$javascript\""
      exit 1
    fi
    node "$javascript/scripts/build.mjs" --outfile="$copy"
    read_banner "$copy" || { print -u2 "The build has no CRTDisplayKit banner: $copy"; exit 1; }
    print "Wrote $copy from CRTDisplayKit $version ($commit${modified:+, modified})"
    ;;

  check)
    [[ $# -eq 1 ]] || usage
    name="${copy:t}"
    if ! read_banner "$copy"; then
      print "warning: $name has no CRTDisplayKit banner; rebuild it with $script_name build."
      exit 0
    fi
    if ! git -C "$displaykit" rev-parse --git-dir >/dev/null 2>&1; then
      print "warning: Cannot check $name (CRTDisplayKit $version, $commit): $displaykit is not a git checkout."
      exit 0
    fi
    if [[ -n "$modified" ]]; then
      print "warning: $name was built from uncommitted CRTDisplayKit changes on top of $commit. Rebuild it once they are committed."
    fi
    if ! git -C "$displaykit" cat-file -e "$commit^{commit}" 2>/dev/null; then
      print "warning: $name was built from CRTDisplayKit $commit, which $displaykit does not have."
    elif ! git -C "$displaykit" diff --quiet "$commit" HEAD -- "${bundle_inputs[@]}"; then
      current_commit="$(git -C "$displaykit" rev-parse --short HEAD)"
      print "warning: $name is CRTDisplayKit $version ($commit); the engine has changed since, now at $current_commit. Rebuild the copy if <crt-monitor> should follow it."
    fi
    if [[ -z "$modified" ]] && uncommitted_inputs; then
      print "warning: $displaykit has uncommitted engine changes that $name does not include."
    fi
    ;;

  *)
    usage
    ;;
esac
