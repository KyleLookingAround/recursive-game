#!/bin/sh
# Print the path of the pinned Chrome for Testing build (version in tools/chrome-version), downloading it once.
# The golden screens are made with this exact build; CI uses it so its renders match the references.
#   CHROME=$(tools/chrome.sh) python3 test.py
set -e
VER=$(tr -d ' \n' < "$(dirname "$0")/chrome-version")
DIR="${CHROME_CACHE:-$HOME/.cache/recursive-chrome}/$VER"
BIN="$DIR/chrome-linux64/chrome"
if [ ! -x "$BIN" ]; then
  mkdir -p "$DIR"
  curl -sSfL -o "$DIR/chrome.zip" "https://storage.googleapis.com/chrome-for-testing-public/$VER/linux64/chrome-linux64.zip"
  (cd "$DIR" && unzip -q -o chrome.zip && rm chrome.zip)
fi
echo "$BIN"
