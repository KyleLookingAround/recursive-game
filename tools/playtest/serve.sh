#!/bin/bash
# Start the live playtest browser (srv.py) detached from this shell, and wait until its page is up.
#   tools/playtest/serve.sh [--resume] [page.html]   start (--resume: from the last session's save, cmd/last-save.json)
#   tools/playtest/serve.sh stop                     stop it (only the process in cmd/srv.pid)
# Detached (setsid, nohup), the server outlives the shell that started it, so a long session is not cut off when a
# background command hits its time limit. Its output goes to cmd/srv.log. Build first: npm run build.
H="$(cd "$(dirname "$0")" && pwd)"; D="$H/cmd"; mkdir -p "$D"
alive(){ [ -f "$D/srv.pid" ] && p=$(cat "$D/srv.pid") && grep -qs srv.py "/proc/$p/cmdline"; }
if [ "$1" = stop ]; then alive && kill "$p" && echo "stopped $p"; rm -f "$D/srv.pid"; exit 0; fi
if alive; then echo "already serving (pid $p)"; exit 0; fi
rm -f "$D/srv.pid"
setsid nohup python3 "$H/srv.py" "$@" > "$D/srv.log" 2>&1 < /dev/null &
for i in $(seq 1 300); do alive && { echo "serving (pid $p)"; exit 0; }; sleep 0.2; done
echo "the playtest server did not start: see $D/srv.log"; exit 1
