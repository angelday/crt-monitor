#!/bin/zsh
set -euo pipefail

script_dir="${0:A:h}"
repository_root="${script_dir:h:h}"
# A CRTDisplayKit checkout beside this repository, or the one CRTDISPLAYKIT_DIR names.
displaykit_package="${CRTDISPLAYKIT_DIR:-${repository_root:h}/CRTDisplayKit}"
displaykit_package="${displaykit_package:A}"
extension_root="${repository_root}/Aseprite/Extension/src"
output_directory="${repository_root}/Aseprite/Extension/Distribution"
# The customer guide, with the changelog, that every package and release carries.
customer_readme="${repository_root}/Aseprite/Extension/README.txt"
# Each release's commit of this repository and CRTDisplayKit revision, public
# so that a native build can bundle the release from source.
releases_file="${repository_root}/Aseprite/Extension/releases.txt"
signing_identity="${CRT_MONITOR_SIGNING_IDENTITY:-}"

# The package is for macOS unless it also gets both C++ helpers, built from the
# same CRTDisplayKit checkout.
windows_helper=""
linux_helper=""
for argument in "$@"; do
  case "${argument}" in
    --windows-helper=*) windows_helper="${argument#*=}" ;;
    --linux-helper=*) linux_helper="${argument#*=}" ;;
    *) print -u2 "Usage: ${0:t} [--windows-helper=<crtdisplaykit-jobs.exe> --linux-helper=<crtdisplaykit>]"; exit 1 ;;
  esac
done
all_systems=false
if [[ -n "${windows_helper}" || -n "${linux_helper}" ]]; then
  if [[ -z "${windows_helper}" || -z "${linux_helper}" ]]; then
    print -u2 "Give both --windows-helper and --linux-helper, or neither."
    exit 1
  fi
  if [[ "$(head -c 2 "${windows_helper}" 2>/dev/null)" != "MZ" ]]; then
    print -u2 "${windows_helper} is not a Windows program."
    exit 1
  fi
  if [[ "$(head -c 4 "${linux_helper}" 2>/dev/null | tail -c 3)" != "ELF" ]]; then
    print -u2 "${linux_helper} is not a Linux program."
    exit 1
  fi
  all_systems=true
fi
package_name="CRTMonitor-macOS"
[[ "${all_systems}" == true ]] && package_name="CRTMonitor"
extension_version="$(sed -n 's/.*"version": "\([^"]*\)".*/\1/p' "${extension_root}/package.json")"
if [[ -z "${extension_version}" || "${extension_version}" == *[^0-9.]* ]]; then
  print -u2 "package.json must declare a numeric extension version."
  exit 1
fi
# A release includes README.txt and Distribution's samples besides the
# extension. It goes to Distribution's dist folder as <name>-<version>.zip, the
# download, with that zip unpacked beside it.
dist_directory="${output_directory}/dist"
output_archive="${dist_directory}/${package_name}.aseprite-extension"
release_name="${package_name}-${extension_version}"
source_archive_name="${release_name}-source"

if [[ -z "${signing_identity}" ]]; then
  # Sign by certificate hash: codesign can misread a non-ASCII certificate name
  # when the calling environment uses a legacy text encoding.
  signing_identity="$(security find-identity -v -p codesigning | awk '/"Developer ID Application:/ { print $2; exit }')"
  if [[ -z "${signing_identity}" ]]; then
    print -u2 "A Developer ID Application certificate is required. Install one, or set CRT_MONITOR_SIGNING_IDENTITY."
    exit 1
  fi
elif [[ "${signing_identity}" != Developer\ ID\ Application:* ]]; then
  print -u2 "CRT_MONITOR_SIGNING_IDENTITY must name a Developer ID Application certificate."
  exit 1
fi

displaykit_revision="$(git -C "${displaykit_package}" rev-parse HEAD)"
displaykit_modified=false
[[ -n "$(git -C "${displaykit_package}" status --porcelain)" ]] && displaykit_modified=true
repository_commit="$(git -C "${repository_root}" rev-parse HEAD)"
repository_modified=false
[[ -n "$(git -C "${repository_root}" status --porcelain -- Aseprite ':!Aseprite/Extension/releases.txt' Licenses)" ]] && repository_modified=true

release_temporary_directory="$(mktemp -d /tmp/crt-monitor-release.XXXXXX)"
trap 'rm -rf "${release_temporary_directory}"' EXIT
staging_directory="${release_temporary_directory}/CRTMonitor"
source_staging_directory="${release_temporary_directory}/${source_archive_name}"
arm64_build_directory="${release_temporary_directory}/arm64-build"
x86_64_build_directory="${release_temporary_directory}/x86_64-build"
helper_path="${staging_directory}/bin/macos/crtdisplaykit"

mkdir -p "${staging_directory}/bin/macos" "${output_directory}"

swift build --package-path "${displaykit_package}" -c release --product crtdisplaykit --triple arm64-apple-macosx15.0 --scratch-path "${arm64_build_directory}"
swift build --package-path "${displaykit_package}" -c release --product crtdisplaykit --triple x86_64-apple-macosx15.0 --scratch-path "${x86_64_build_directory}"
arm64_binary_directory="$(swift build --package-path "${displaykit_package}" -c release --triple arm64-apple-macosx15.0 --scratch-path "${arm64_build_directory}" --show-bin-path)"
x86_64_binary_directory="$(swift build --package-path "${displaykit_package}" -c release --triple x86_64-apple-macosx15.0 --scratch-path "${x86_64_build_directory}" --show-bin-path)"
lipo -create \
  "${arm64_binary_directory}/crtdisplaykit" \
  "${x86_64_binary_directory}/crtdisplaykit" \
  -output "${helper_path}"

codesign --force --options runtime --timestamp --sign "${signing_identity}" "${helper_path}"
codesign --verify --strict --verbose=2 "${helper_path}"

# Every build carries its license notices.
mkdir -p "${staging_directory}/licenses"
cp "${displaykit_package}/LICENSE" "${staging_directory}/licenses/GPL-2.0.txt"
cp "${repository_root}/Licenses/MIT.txt" "${staging_directory}/licenses/MIT.txt"
for bundle in "${arm64_binary_directory}/"*.bundle; do
  [[ -d "${bundle}" ]] && cp -R "${bundle}" "${staging_directory}/bin/macos/"
done
if [[ "${all_systems}" == true ]]; then
  mkdir -p "${staging_directory}/licenses/ThirdParty"
  cp "${displaykit_package}/Cpp/ThirdParty/lodepng/LICENSE" "${staging_directory}/licenses/ThirdParty/lodepng-LICENSE.txt"
  cp "${displaykit_package}/Cpp/ThirdParty/volk/LICENSE.md" "${staging_directory}/licenses/ThirdParty/volk-LICENSE.md"
  cp "${displaykit_package}/Cpp/ThirdParty/Vulkan-Headers/LICENSE.md" "${staging_directory}/licenses/ThirdParty/Vulkan-Headers-LICENSE.md"
  cp "${displaykit_package}/Cpp/ThirdParty/glfw/LICENSE.md" "${staging_directory}/licenses/ThirdParty/glfw-LICENSE.md"
  mkdir -p "${staging_directory}/bin/windows" "${staging_directory}/bin/linux"
  install -m 755 "${windows_helper}" "${staging_directory}/bin/windows/crtdisplaykit-jobs.exe"
  # Aseprite keeps the archive's permission bits when it installs the extension.
  install -m 755 "${linux_helper}" "${staging_directory}/bin/linux/crtdisplaykit"
fi

# The matching source archive, in the release zip beside the extension.
source_directory="${source_staging_directory}/CRTDisplayKit"
mkdir -p "${source_directory}/Tests/CRTDisplayKitTests/Resources"
cp "${displaykit_package}/Package.swift" "${displaykit_package}/LICENSE" "${source_directory}/"
cp -R "${displaykit_package}/Sources" "${source_directory}/"
cp "${displaykit_package}/Tests/CRTDisplayKitTests/"*.swift "${source_directory}/Tests/CRTDisplayKitTests/"
cp "${script_dir}/package-release.sh" "${source_staging_directory}/"
if [[ "${all_systems}" == true ]]; then
  # Include CMake inputs and vendored dependencies with their notices.
  mkdir -p "${source_directory}/Cpp"
  cp -R "${displaykit_package}/Cpp"/{CMakeLists.txt,README.md,CLI,Examples,Include,Scripts,Shaders,Sources,Tests,ThirdParty} "${source_directory}/Cpp/"
fi
cat > "${source_directory}/Tests/CRTDisplayKitTests/Resources/README.md" <<'EOF'
The helper's production source is included. Test fixtures are omitted because building crtdisplaykit does not need them. Configuration tests can run independently; the renderer conformance tests need the fixtures from a source checkout.
EOF
cat > "${source_staging_directory}/README.md" <<'EOF'
The crtdisplaykit helper is GPL-2.0-or-later. This archive contains its matching production source and build inputs, the packaged Lua extension under extension/, and license notices under licenses/. With Swift 6 and macOS 15+, build the helper from CRTDisplayKit:

swift build -c release --product crtdisplaykit --triple arm64-apple-macosx15.0 --scratch-path /tmp/crtdisplaykit-source-arm64
swift build -c release --product crtdisplaykit --triple x86_64-apple-macosx15.0 --scratch-path /tmp/crtdisplaykit-source-x86_64

Use a separate scratch directory for each architecture, combine the executables with lipo, and sign for your own distribution. Copy the generated CRTDisplayKit_CRTDisplayKit.bundle beside the universal executable in bin/macos. The included release script records the exact commands used in the CRT Monitor for Aseprite repository; it is supplied as a reference, rather than a standalone build script for this archive. CPU render and preview paths are retained; renderer source and shader resources are included. Artwork test fixtures are not part of this helper's runtime or source grant. Source code is supplied without warranty under the accompanying license. c64-bitmap.lua, a port of GPL-2.0-or-later code, is GPL-2.0-or-later too; the other Lua extension source retains its MIT notice.

To assemble the extension, start with the files in extension/, add the helpers and their resources under bin/ using the layout in BUILD-INFO.txt, and copy licenses/ and README.txt into that folder. Add SOURCE.txt identifying your matching source download, then ZIP the folder's contents and use the .aseprite-extension suffix.
EOF

if [[ "${all_systems}" == true ]]; then
  cat >> "${source_staging_directory}/README.md" <<'EOF'

The Windows and Linux helpers use the GPL-2.0-or-later C++ sources under CRTDisplayKit/Cpp. Third-party notices are in Cpp/ThirdParty. From CRTDisplayKit, use CMake 3.25 or later and a C++20 compiler.

On Windows, run these commands in the x64 Native Tools Command Prompt for Visual Studio 2022 with Ninja installed.

cmake -S Cpp -B build-windows -G Ninja -DCMAKE_BUILD_TYPE=Release -DCRTDISPLAYKIT_VIEWER=OFF
cmake --build build-windows --target crtdisplaykit-jobs

On Linux, use a toolchain with static runtime libraries.

cmake -S Cpp -B build-linux -DCMAKE_BUILD_TYPE=Release -DCRTDISPLAYKIT_VIEWER=OFF -DCRTDISPLAYKIT_STATIC_CLI=ON
cmake --build build-linux --target crtdisplaykit-cli
EOF
fi

cp "${extension_root}/"{package.json,crt-monitor.lua,c64-bitmap.lua,crtdisplaykit-helper.lua,crt-monitor.aseprite-keys} "${staging_directory}/"

cp "${customer_readme}" "${staging_directory}/README.txt"
# Pictures to try the monitor with; README.txt's Sample images section names them.
mkdir -p "${staging_directory}/samples"
cp "${output_directory}/samples/"*.png "${staging_directory}/samples/"
mkdir -p "${source_staging_directory}/extension"
cp "${staging_directory}/"{package.json,crt-monitor.lua,c64-bitmap.lua,crtdisplaykit-helper.lua,crt-monitor.aseprite-keys,README.txt} "${source_staging_directory}/extension/"
cp -R "${staging_directory}/licenses" "${source_staging_directory}/"
{
  print "CRT Monitor ${extension_version}"
  print "Extension: ${output_archive:t}"
  print "CRTDisplayKit revision: ${displaykit_revision}"
  if [[ "${displaykit_modified}" == true ]]; then
    print "CRTDisplayKit working tree: modified; this archive contains the build inputs."
  fi
  print ""
  print "SHA-256 of packaged helpers:"
  (cd "${staging_directory}"; shasum -a 256 bin/*/crtdisplaykit*)
} > "${source_staging_directory}/BUILD-INFO.txt"

(
  cd "${release_temporary_directory}"
  COPYFILE_DISABLE=1 zip -r -q "${release_temporary_directory}/${source_archive_name}.zip" "${source_archive_name}" -x '*/.DS_Store' '*/._*'
)
source_checksum="$(shasum -a 256 "${release_temporary_directory}/${source_archive_name}.zip" | awk '{ print $1 }')"
cat > "${staging_directory}/SOURCE.txt" <<EOF
CRT Monitor ${extension_version}

The bundled crtdisplaykit helpers and c64-bitmap.lua are GPL-2.0-or-later.
License notices are in licenses/.

Matching source and build instructions: ${source_archive_name}.zip
SHA-256: ${source_checksum}

The source archive comes with this extension in ${release_name}.zip, the
download on the release page:
https://angelday.itch.io/crt-monitor-for-aseprite

The source archive is not installed into Aseprite.
EOF
package_entries=(package.json crt-monitor.lua c64-bitmap.lua crtdisplaykit-helper.lua crt-monitor.aseprite-keys bin licenses README.txt samples SOURCE.txt)
(
  cd "${staging_directory}"
  COPYFILE_DISABLE=1 zip -r -q "${release_temporary_directory}/${output_archive:t}" "${package_entries[@]}" -x '*/.DS_Store' '*/._*'
)
unzip -tq "${release_temporary_directory}/${output_archive:t}"
mkdir -p "${dist_directory}"

# The download: the extension with its matching source, README.txt for
# installing it, and the samples, at the top of the zip, which every system
# unpacks into a folder named after it.
unzip -tq "${release_temporary_directory}/${source_archive_name}.zip"
release_folder="${release_temporary_directory}/${release_name}"
mkdir -p "${release_folder}"
mv "${release_temporary_directory}/${output_archive:t}" "${release_temporary_directory}/${source_archive_name}.zip" "${release_folder}/"
cp "${customer_readme}" "${release_folder}/README.txt"
mkdir -p "${release_folder}/samples"
cp "${output_directory}/samples/"*.png "${release_folder}/samples/"
(
  cd "${release_folder}"
  COPYFILE_DISABLE=1 zip -r -q "${release_temporary_directory}/${release_name}.zip" . -x '.DS_Store' '*/.DS_Store' '._*' '*/._*'
)
unzip -tq "${release_temporary_directory}/${release_name}.zip"
release_archive="${dist_directory}/${release_name}.zip"
unpacked_directory="${dist_directory}/${release_name}"
rm -rf "${unpacked_directory}"
mv -f "${release_temporary_directory}/${release_name}.zip" "${release_archive}"
unzip -q "${release_archive}" -d "${unpacked_directory}"
print "Created release ${release_archive}"
print "Unpacked it to ${unpacked_directory}"
print "Publish ${release_archive:t}: it holds the extension, its matching source, README.txt, and the samples."

# Record this version's commits, replacing an earlier build's. Only commits
# anyone can fetch are worth recording.
if [[ "${repository_modified}" == true ]]; then
  print -u2 "Not recorded in ${releases_file:t}: Aseprite/ or Licenses/ has uncommitted changes, so no commit matches this build."
elif [[ "${displaykit_modified}" == true ]]; then
  print -u2 "Not recorded in ${releases_file:t}: the CRTDisplayKit checkout has uncommitted changes, so no revision matches this build."
else
  {
    grep -v -E "^${extension_version//./\.}[[:space:]]" "${releases_file}" || true
    print "${extension_version}\t${repository_commit}\t${displaykit_revision}"
  } > "${release_temporary_directory}/releases.txt"
  mv -f "${release_temporary_directory}/releases.txt" "${releases_file}"
  print "Recorded ${extension_version} in ${releases_file}; commit it once the release is published."
  if [[ -z "$(git -C "${repository_root}" branch -r --contains "${repository_commit}" 2>/dev/null)" ]]; then
    print -u2 "${repository_commit} is on no remote branch yet: push it before publishing this release."
  fi
  if [[ -z "$(git -C "${displaykit_package}" branch -r --contains "${displaykit_revision}" 2>/dev/null)" ]]; then
    print -u2 "CRTDisplayKit ${displaykit_revision} is on no remote branch yet: push it before publishing this release."
  fi
fi
