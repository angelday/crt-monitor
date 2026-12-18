#!/bin/zsh
# Records CRT Monitor Native's changes from an Aseprite checkout into Aseprite/:
# new files as they are, and each changed Aseprite file as the lines it adds,
# with where they go. The checkout must be at the pinned commit, and its
# changes must only add lines, so Aseprite/ never holds Aseprite's own text.
#
#   record.sh [--remove] [<aseprite checkout>]     default: work/aseprite, where build.sh builds
#
# A file in Aseprite/ that the checkout no longer changes or adds stops the
# recording, so an incomplete checkout cannot drop it; --remove drops such files.
set -euo pipefail

kit="${0:A:h}"
source "${kit}/versions.env"
remove=false
if [[ "${1:-}" == --remove ]]; then
  remove=true
  shift
fi
checkout="${1:-${kit}/work/aseprite}"
checkout="${checkout:A}"

fail() { print -u2 "record.sh: $1"; exit 1; }

[[ -d "${checkout}/.git" || -f "${checkout}/.git" ]] || fail "${checkout} is not an Aseprite checkout."
[[ "$(git -C "${checkout}" rev-parse HEAD)" == "${ASEPRITE_COMMIT}" ]] \
  || fail "${checkout} is not at ${ASEPRITE_TAG} (${ASEPRITE_COMMIT})."

staging="$(mktemp -d "${TMPDIR:-/tmp}/crt-monitor-native-record.XXXXXX")"
trap 'rm -rf "${staging}"' EXIT

# Changed Aseprite files: <path>.insertions holds the file's SHA-256 as pinned,
# then one "after <line> <count>" header per insertion, each followed by the
# <count> lines that go after line <line> of the pinned file.
changed=("${(@f)$(git -C "${checkout}" diff --name-only HEAD)}")
for file in "${changed[@]}"; do
  [[ -n "${file}" ]] || continue
  [[ -f "${checkout}/${file}" ]] || fail "${file} changed, and only changes to files can be recorded, not to submodules or removed files."
  target="${staging}/${file}.insertions"
  mkdir -p "${target:h}"
  print "sha256 $(git -C "${checkout}" show "HEAD:${file}" | shasum -a 256 | awk '{ print $1 }')" > "${target}"
  git -C "${checkout}" diff -U0 --no-color --no-ext-diff HEAD -- "${file}" | awk -v file="${file}" '
    /^(diff |index |--- |\+\+\+ )/ { next }
    /^@@ / {
      split($2, old, ",")
      if (old[2] != "0") { print "record.sh: " file " changes or removes Aseprite lines; only additions can be recorded." > "/dev/stderr"; exit 1 }
      split($3, new, ",")
      count = (new[2] == "") ? 1 : new[2]
      print "after " substr(old[1], 2) " " count
      next
    }
    /^\+/ { print substr($0, 2); next }
    { print "record.sh: " file " has a line record.sh cannot read: " $0 > "/dev/stderr"; exit 1 }
  ' >> "${target}"
done

# New files, as they are.
added=("${(@f)$(git -C "${checkout}" ls-files --others --exclude-standard)}")
for file in "${added[@]}"; do
  [[ -n "${file}" ]] || continue
  mkdir -p "${staging}/${file:h}"
  cp "${checkout}/${file}" "${staging}/${file}"
done

if [[ "${remove}" == false && -d "${kit}/Aseprite" ]]; then
  dropped=()
  for file in "${kit}/Aseprite"/**/*(.N); do
    [[ -f "${staging}/${file#${kit}/Aseprite/}" ]] || dropped+=("${file#${kit}/Aseprite/}")
  done
  (( ${#dropped} == 0 )) || fail "the checkout no longer has ${dropped[*]}. Run with --remove to drop them from Aseprite/."
fi
rm -rf "${kit}/Aseprite"
mv "${staging}" "${kit}/Aseprite"
trap - EXIT
chmod 755 "${kit}/Aseprite"
print "Recorded ${#changed[@]} changed and ${#added[@]} new files from ${checkout} into ${kit}/Aseprite."
