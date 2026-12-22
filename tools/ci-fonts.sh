#!/usr/bin/env bash
# Installs the six Ubuntu font packages the pages and golden screens are drawn with (CI only; needs sudo).
# They are kept in ~/.cache/recursive-fonts, which CI caches (.github/workflows/check.yml): on 22 Dec 2026 one job
# spent 5m48s of its 10 minutes fetching 11.5 MB of them from a slow mirror, and a good build was cancelled.
set -euo pipefail
DIR="$HOME/.cache/recursive-fonts"
FONTS=(fonts-inter fonts-jetbrains-mono fonts-dejavu-core fonts-noto-color-emoji fonts-freefont-ttf fonts-liberation)
if compgen -G "$DIR/*.deb" >/dev/null && sudo dpkg -i "$DIR"/*.deb >/dev/null; then
  echo "fonts: from the cache"
else
  rm -rf "$DIR"; mkdir -p "$DIR"
  sudo apt-get update
  (cd "$DIR" && apt-get download "${FONTS[@]}")
  sudo dpkg -i "$DIR"/*.deb >/dev/null || sudo apt-get install -y --no-install-recommends "${FONTS[@]}"
  echo "fonts: downloaded"
fi
for f in "${FONTS[@]}"; do dpkg -s "$f" >/dev/null 2>&1 || { echo "fonts: $f is not installed"; exit 1; }; done
