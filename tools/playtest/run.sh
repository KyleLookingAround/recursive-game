#!/bin/bash
# Send a Python snippet (stdin) to the live playtest browser and print its output.
D="$(cd "$(dirname "$0")" && pwd)/cmd"; mkdir -p "$D"; n=$(date +%s%N)
cat > "$D/$n.tmp"; mv "$D/$n.tmp" "$D/$n.py"
for i in $(seq 1 3000); do [ -f "$D/$n.out" ] && { cat "$D/$n.out"; rm "$D/$n.out"; exit 0; }; sleep 0.2; done; echo TIMEOUT
