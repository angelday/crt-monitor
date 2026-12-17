#!/bin/zsh
# Builds Aseprite with CRT Monitor Native for this Mac from the sources pinned
# in versions.env: Aseprite, its prebuilt Skia, and CRTDisplayKit, with the
# files in Aseprite/ added. Everything goes into work/, and the app is
# work/build/bin/Aseprite.app. Run it again after an update; it rebuilds only
# what changed.
#
#   build.sh [--probe]
#
# --probe also builds and runs crt-monitor-probe, which checks the live view's
# parts that need no window.
#
# Set CRTDISPLAYKIT_DIR to a CRTDisplayKit checkout to build with it instead of
# the pinned commit, and CRT_MONITOR_NATIVE_WORK to use another work folder.
set -euo pipefail

kit="${0:A:h}"
source "${kit}/versions.env"
work="${CRT_MONITOR_NATIVE_WORK:-${kit}/work}"
work="${work:A}"
probe=false
for argument in "$@"; do
  case "${argument}" in
    --probe) probe=true ;;
    *) print -u2 "Usage: ${0:t} [--probe]"; exit 1 ;;
  esac
done

fail() { print -u2 "build.sh: $1"; exit 1; }
step() { print "==> $1"; }

[[ "$(uname -s)" == Darwin ]] || fail "CRT Monitor Native builds on macOS only for now."
xcode-select -p >/dev/null 2>&1 || fail "Install Xcode, or its Command Line Tools with: xcode-select --install"
for tool in git cmake ninja curl unzip shasum; do
  command -v "${tool}" >/dev/null || fail "${tool} is missing. With Homebrew: brew install cmake ninja"
done
case "$(uname -m)" in
  arm64) architecture=arm64; skia_architecture=arm64; skia_sha256="${SKIA_SHA256_ARM64}" ;;
  x86_64) architecture=x86_64; skia_architecture=x64; skia_sha256="${SKIA_SHA256_X64}" ;;
  *) fail "Unsupported Mac architecture $(uname -m)." ;;
esac
mkdir -p "${work}/downloads"

# Aseprite at the pinned commit, with its submodules.
aseprite="${work}/aseprite"
if [[ ! -e "${aseprite}/.git" ]]; then
  step "Downloading Aseprite ${ASEPRITE_TAG}"
  git -c advice.detachedHead=false clone --quiet --recursive --depth 1 --shallow-submodules --branch "${ASEPRITE_TAG}" \
    "${ASEPRITE_REPOSITORY}" "${aseprite}"
fi
[[ "$(git -C "${aseprite}" rev-parse HEAD)" == "${ASEPRITE_COMMIT}" ]] \
  || fail "${aseprite} is not at ${ASEPRITE_TAG} (${ASEPRITE_COMMIT}). Delete ${work} to start over."
git -C "${aseprite}" submodule update --quiet --init --recursive

# CRTDisplayKit: a given checkout, or the pinned commit.
if [[ -n "${CRTDISPLAYKIT_DIR:-}" ]]; then
  crtdisplaykit="${CRTDISPLAYKIT_DIR:A}"
  [[ -f "${crtdisplaykit}/Cpp/CMakeLists.txt" ]] || fail "CRTDISPLAYKIT_DIR=${CRTDISPLAYKIT_DIR} is not a CRTDisplayKit checkout."
  step "Using CRTDisplayKit from ${crtdisplaykit}"
else
  crtdisplaykit="${work}/CRTDisplayKit"
  if [[ ! -e "${crtdisplaykit}/.git" ]]; then
    step "Downloading CRTDisplayKit"
    git init --quiet "${crtdisplaykit}"
    git -C "${crtdisplaykit}" remote add origin "${CRTDISPLAYKIT_REPOSITORY}"
  fi
  if [[ "$(git -C "${crtdisplaykit}" rev-parse --verify --quiet HEAD || true)" != "${CRTDISPLAYKIT_COMMIT}" ]]; then
    git -C "${crtdisplaykit}" fetch --quiet --depth 1 origin "${CRTDISPLAYKIT_COMMIT}"
    git -C "${crtdisplaykit}" checkout --quiet --detach "${CRTDISPLAYKIT_COMMIT}"
  fi
fi

# Aseprite's prebuilt Skia, checked against its pinned SHA-256.
skia="${work}/skia-${SKIA_RELEASE}-${skia_architecture}"
if [[ ! -f "${skia}/out/Release-${skia_architecture}/libskia.a" ]]; then
  archive="${work}/downloads/Skia-macOS-Release-${skia_architecture}-${SKIA_RELEASE}.zip"
  if [[ ! -f "${archive}" ]]; then
    step "Downloading Skia ${SKIA_RELEASE}"
    curl --fail --location --silent --show-error --output "${archive}.part" \
      "https://github.com/aseprite/skia/releases/download/${SKIA_RELEASE}/Skia-macOS-Release-${skia_architecture}.zip"
    mv "${archive}.part" "${archive}"
  fi
  actual="$(shasum -a 256 "${archive}" | awk '{ print $1 }')"
  if [[ -z "${skia_sha256}" ]]; then
    print -u2 "build.sh: versions.env pins no SHA-256 for ${archive:t}; it is ${actual}."
  elif [[ "${actual}" != "${skia_sha256}" ]]; then
    rm -f "${archive}"
    fail "Skia's download does not match versions.env and was deleted; run build.sh again."
  fi
  rm -rf "${skia}.part"
  mkdir -p "${skia}.part"
  unzip -q "${archive}" -d "${skia}.part"
  rm -rf "${skia}"
  mv "${skia}.part" "${skia}"
fi

# CRT Monitor Native's files. A file is written only when its content changes,
# so a rebuild compiles only what changed, and a file someone edited in work/
# is never overwritten: record.sh takes such edits into Aseprite/.
step "Adding CRT Monitor Native to Aseprite"
insert() {
  # Writes the pinned file at $2 with the insertions in $1 to standard output.
  awk -v spec="$1" '
    BEGIN {
      if ((getline header < spec) <= 0) { print "build.sh: " spec " is empty" > "/dev/stderr"; exit 1 }
      while ((getline line < spec) > 0) {
        split(line, field, " ")
        if (field[1] != "after" || field[3] !~ /^[0-9]+$/) { print "build.sh: " spec " is malformed at: " line > "/dev/stderr"; exit 1 }
        for (n = 0; n < field[3]; n++) {
          if ((getline text < spec) <= 0) { print "build.sh: " spec " ends early" > "/dev/stderr"; exit 1 }
          added[field[2]] = added[field[2]] text "\n"
        }
      }
      if (0 in added) printf "%s", added[0]
    }
    { print; if (NR in added) printf "%s", added[NR] }
  ' "$2"
}
place() {
  # Puts the file at $1 into Aseprite as $2 unless it is already there.
  local result="$1" destination="${aseprite}/$2" pinned="$3"
  if [[ -f "${destination}" ]] && cmp -s "${result}" "${destination}"; then
    return
  fi
  if [[ -f "${destination}" ]] && ! { [[ -n "${pinned}" ]] && cmp -s "${pinned}" "${destination}"; } \
      && [[ -f "${work}/placed/$2" ]] && ! cmp -s "${work}/placed/$2" "${destination}"; then
    fail "${destination} has edits that are not in ${kit}/Aseprite. Run record.sh to keep them, or delete the file to drop them."
  fi
  mkdir -p "${destination:h}" "${work}/placed/${2:h}"
  cp "${result}" "${destination}"
  cp "${result}" "${work}/placed/$2"
}
scratch="$(mktemp -d "${TMPDIR:-/tmp}/crt-monitor-native-build.XXXXXX")"
trap 'rm -rf "${scratch}"' EXIT
kit_files=("${kit}/Aseprite"/**/*(.N))
# Every insertion must match its pinned file before anything is placed.
mismatched=()
for file in "${kit_files[@]}"; do
  [[ "${file}" == *.insertions ]] || continue
  target="${${file#${kit}/Aseprite/}%.insertions}"
  expected="$(head -n 1 "${file}" | awk '{ print $2 }')"
  actual="$(git -C "${aseprite}" show "${ASEPRITE_COMMIT}:${target}" 2>/dev/null | shasum -a 256 | awk '{ print $1 }')"
  [[ "${actual}" == "${expected}" ]] || mismatched+=("${target}")
done
(( ${#mismatched} == 0 )) \
  || fail "Aseprite ${ASEPRITE_TAG} does not have the files these insertions were recorded against: ${mismatched[*]}"
for file in "${kit_files[@]}"; do
  relative="${file#${kit}/Aseprite/}"
  if [[ "${relative}" == *.insertions ]]; then
    target="${relative%.insertions}"
    git -C "${aseprite}" show "${ASEPRITE_COMMIT}:${target}" > "${scratch}/pinned"
    insert "${file}" "${scratch}/pinned" > "${scratch}/result"
    place "${scratch}/result" "${target}" "${scratch}/pinned"
  else
    place "${file}" "${relative}" ""
  fi
done

# Configure once, then build.
build="${work}/build"
if [[ ! -f "${build}/build.ninja" ]]; then
  step "Configuring"
  cmake -S "${aseprite}" -B "${build}" -G Ninja \
    -DCMAKE_BUILD_TYPE=Release \
    -DCMAKE_OSX_ARCHITECTURES="${architecture}" \
    -DCMAKE_OSX_DEPLOYMENT_TARGET=14.0 \
    -DCMAKE_POLICY_VERSION_MINIMUM=3.5 \
    -DLAF_BACKEND=skia \
    -DSKIA_DIR="${skia}" \
    -DSKIA_LIBRARY_DIR="${skia}/out/Release-${skia_architecture}" \
    -DSKIA_LIBRARY="${skia}/out/Release-${skia_architecture}/libskia.a" \
    -DCRTDISPLAYKIT_DIR="${crtdisplaykit}/Cpp" >"${work}/configure.log" \
    || fail "Configuring failed; see ${work}/configure.log."
else
  cmake -DCRTDISPLAYKIT_DIR="${crtdisplaykit}/Cpp" "${build}" >"${work}/configure.log" \
    || fail "Configuring failed; see ${work}/configure.log."
fi
step "Building (the first build takes a while)"
ninja -C "${build}" aseprite
if [[ "${probe}" == true ]]; then
  ninja -C "${build}" crt-monitor-probe
  "${build}/bin/crt-monitor-probe"
fi
print
print "Built ${build}/bin/Aseprite.app"
