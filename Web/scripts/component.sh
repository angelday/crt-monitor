#!/bin/zsh
set -euo pipefail

# Builds and checks copies of <crt-monitor> that other products in this
# repository carry, such as the browser extension's classic script.
#
#   component.sh build esm|iife OUTFILE [--require-committed]
#   component.sh stamp FILE
#   component.sh check FILE
#
# build runs Web/scripts/build.mjs, so every copy is built with the element's
# options. Its first line is the element's banner:
#
#   // <crt-monitor> 1.0.0 (3f6a7f7)
#   // <crt-monitor> 1.0.0 (3f6a7f7, modified)   built from uncommitted changes
#
# --require-committed refuses to build from uncommitted changes under Web/, so
# the copy can be rebuilt from its stamp alone.
#
# An OUTFILE that ends in a version, such as crt-monitor-1.0.0.js, is a file
# pages elsewhere load and expect never to change. build writes one only once:
# it needs --require-committed, a number that is the element's version, and no
# file there yet.
#
# stamp prints a copy's version and commit as one token, 1.0.0-3f6a7f7, for
# cache-busting query strings and deploy messages.
#
# check compares a copy's stamp with this checkout and prints an Xcode-style
# "warning:" line for each way the copy is behind it. It always exits 0: a stale
# copy is something to know about, not a broken build.

script_name="${0:t}"
web="${0:A:h:h}"
repository="${web:h}"
# Everything the bundle is built from, relative to the repository.
bundle_inputs=(Web/src Web/vendor Web/package.json Web/scripts)

usage() {
  print -u2 "usage: $script_name build esm|iife OUTFILE [--require-committed]"
  print -u2 "       $script_name stamp FILE"
  print -u2 "       $script_name check FILE"
  exit 2
}

# Sets version, commit and modified from FILE's banner; returns 1 without one.
read_banner() {
  local line
  line="$(sed -n 1p "$1" 2>/dev/null)" || return 1
  if [[ "$line" =~ '^// <crt-monitor> ([0-9]+\.[0-9]+\.[0-9]+) \(([0-9a-f]+)(, modified)?\)$' ]]; then
    version="${match[1]}"
    commit="${match[2]}"
    modified="${match[3]:+yes}"
    return 0
  fi
  return 1
}

uncommitted_inputs() {
  [[ -n "$(git -C "$repository" status --porcelain -- "${bundle_inputs[@]}")" ]]
}

command="${1:-}"
case "$command" in
  build)
    [[ $# -ge 3 && $# -le 4 && ( "$2" == esm || "$2" == iife ) ]] || usage
    format="$2"
    outfile="${3:A}"
    [[ $# -eq 3 || "$4" == --require-committed ]] || usage
    if [[ "${outfile:t}" =~ '-([0-9]+\.[0-9]+\.[0-9]+)\.js$' ]]; then
      named_version="${match[1]}"
      element_version="$(node -p 'require(process.argv[1]).version' "$web/package.json")"
      if [[ -e "$outfile" ]]; then
        print -u2 "${outfile:t} already exists, and a versioned file never changes. Raise the version in Web/package.json and build a new one."
        exit 1
      elif [[ "$named_version" != "$element_version" ]]; then
        print -u2 "${outfile:t} names $named_version, but <crt-monitor> is $element_version."
        exit 1
      elif [[ $# -ne 4 ]]; then
        print -u2 "${outfile:t} is a versioned file; build it with --require-committed."
        exit 1
      fi
    fi
    if [[ $# -eq 4 ]]; then
      if uncommitted_inputs; then
        print -u2 "<crt-monitor> has uncommitted changes; commit them first so this copy matches a commit:"
        git -C "$repository" status --short -- "${bundle_inputs[@]}" >&2
        exit 1
      fi
    fi
    if [[ ! -d "$web/node_modules/esbuild" ]]; then
      print -u2 "esbuild is missing; install the element's dependencies first:"
      print -u2 "  npm ci --prefix \"$web\""
      exit 1
    fi
    mkdir -p "${outfile:h}"
    node "$web/scripts/build.mjs" --format="$format" --outfile="$outfile"
    read_banner "$outfile" || { print -u2 "The build has no <crt-monitor> banner: $outfile"; exit 1; }
    print "Wrote $outfile from <crt-monitor> $version ($commit${modified:+, modified})"
    ;;

  stamp)
    [[ $# -eq 2 ]] || usage
    read_banner "$2" || { print -u2 "No <crt-monitor> banner in $2"; exit 1; }
    print "$version-$commit${modified:+-modified}"
    ;;

  check)
    [[ $# -eq 2 ]] || usage
    file="$2"
    name="${file:t}"
    if ! read_banner "$file"; then
      print "warning: $name has no <crt-monitor> version banner; rebuild it with $script_name build."
      exit 0
    fi
    if ! git -C "$repository" rev-parse --git-dir >/dev/null 2>&1; then
      print "warning: Cannot check $name (<crt-monitor> $version, $commit): $repository is not a git checkout."
      exit 0
    fi
    if [[ -n "$modified" ]]; then
      print "warning: $name was built from uncommitted changes under Web/ on top of $commit. Rebuild it once they are committed."
    fi
    if ! git -C "$repository" cat-file -e "$commit^{commit}" 2>/dev/null; then
      print "warning: $name was built from commit $commit, which the checkout does not have."
    elif ! git -C "$repository" diff --quiet "$commit" HEAD -- "${bundle_inputs[@]}"; then
      current_version="$(node -p 'require(process.argv[1]).version' "$web/package.json" 2>/dev/null || print unknown)"
      current_commit="$(git -C "$repository" rev-parse --short HEAD)"
      print "warning: $name is <crt-monitor> $version ($commit); Web/ has changed since, now $current_version ($current_commit). Rebuild the copy."
    fi
    if [[ -z "$modified" ]] && uncommitted_inputs; then
      print "warning: The checkout has uncommitted changes under Web/ that $name does not include."
    fi
    ;;

  *)
    usage
    ;;
esac
