#!/bin/bash
# Send a Python snippet (stdin) to the live playtest browser and print its output.
# A stopped server (no live process in cmd/srv.pid) is restarted from the last session's save first (serve.sh --resume).
H="$(cd "$(dirname "$0")" && pwd)"; D="$H/cmd"; mkdir -p "$D"; n=$(date +%s%N)
alive(){ [ -f "$D/srv.pid" ] && p=$(cat "$D/srv.pid") && grep -qs srv.py "/proc/$p/cmdline"; }
if ! alive; then echo "(the playtest server was not running: restarting it from the last save)"; "$H/serve.sh" --resume >/dev/null || { echo "could not start it: see $D/srv.log"; exit 1; }; fi
cat > "$D/$n.tmp"; mv "$D/$n.tmp" "$D/$n.py"
for i in $(seq 1 3000); do
  [ -f "$D/$n.out" ] && { cat "$D/$n.out"; rm "$D/$n.out"; exit 0; }
  if (( i % 25 == 0 )) && ! alive; then rm -f "$D/$n.py"; echo "SERVER STOPPED while this ran (restart: tools/playtest/serve.sh --resume)"; exit 1; fi
  sleep 0.2
done; echo TIMEOUT
