#!/bin/zsh
set -euo pipefail

# Rebuilds the extension's copy of <crt-monitor> from this checkout's Web/, in
# the web extension files every browser's build shares.
#
# A content script is a classic script, where `export` is a syntax error, so the
# extension carries the IIFE build, which registers <crt-monitor> when it runs.
# The copy is committed so a browser build does not need Node. The Safari
# extension target's Check Component phase warns when Web/ has moved past it.

browser="${0:A:h:h}"
exec "${browser:h}/Web/scripts/component.sh" build iife "$browser/WebExtension/crt-monitor.js"
