#!/bin/zsh
# Runs live-parity.lua headless in the CRT Monitor Native build that build.sh
# made, against this repository's extension and a crtdisplaykit helper built
# from the same CRTDisplayKit. Settings go to a temporary Aseprite user folder,
# so the run never touches yours.
#
#   Tests/run-live-parity.sh [<320x200 C64 picture>]
#
# The picture defaults to the Flimbo's Quest sample. CRTDISPLAYKIT_DIR and
# CRT_MONITOR_NATIVE_WORK mean what they mean for build.sh.
set -euo pipefail

tests="${0:A:h}"
kit="${tests:h}"
repository="${kit:h:h}"
work="${CRT_MONITOR_NATIVE_WORK:-${kit}/work}"
work="${work:A}"
aseprite="${work}/build/bin/Aseprite.app/Contents/MacOS/aseprite"
crtdisplaykit="${CRTDISPLAYKIT_DIR:-${work}/CRTDisplayKit}"
picture="${1:-${repository}/Aseprite/Extension/Distribution/samples/flimbos-quest-c64.png}"
picture="${picture:A}"

fail() { print -u2 "run-live-parity.sh: $1"; exit 1; }
[[ -x "${aseprite}" ]] || fail "${aseprite} is missing; run build.sh first."
[[ -f "${crtdisplaykit:A}/Package.swift" ]] || fail "${crtdisplaykit} is not a CRTDisplayKit checkout."
[[ -f "${picture}" ]] || fail "${picture} is missing."

run="$(mktemp -d "${TMPDIR:-/tmp}/crt-monitor-native-parity.XXXXXX")"
trap 'rm -rf "${run}"' EXIT

swift build --package-path "${crtdisplaykit:A}" -c release --product crtdisplaykit \
  --scratch-path "${work}/helper-build" >/dev/null
helper_directory="$(swift build --package-path "${crtdisplaykit:A}" -c release \
  --scratch-path "${work}/helper-build" --show-bin-path)"

extension="${run}/extension"
mkdir -p "${extension}/bin/macos" "${run}/capture" "${run}/user"
cp "${repository}/Aseprite/Extension/src/"{package.json,c64-crt-monitor.lua,c64-bitmap.lua,crtdisplaykit-helper.lua} "${extension}/"
cp "${helper_directory}/crtdisplaykit" "${extension}/bin/macos/"
for bundle in "${helper_directory}/"*.bundle(N); do
  cp -R "${bundle}" "${extension}/bin/macos/"
done

ASEPRITE_USER_FOLDER="${run}/user" "${aseprite}" -b \
  --script-param plugin="${extension}" \
  --script-param capture="${run}/capture" \
  --script-param picture="${picture}" \
  --script "${tests}/live-parity.lua" 2>"${run}/stderr.log" | tee "${run}/stdout.log"
summary="$(tail -n 1 "${run}/stdout.log")"
if [[ "${summary}" != *" checks, 0 failed, "* ]]; then
  print -u2 "run-live-parity.sh: the run did not pass. Its standard error:"
  tail -n 40 "${run}/stderr.log" >&2
  exit 1
fi
