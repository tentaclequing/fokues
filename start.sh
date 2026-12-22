#!/usr/bin/env bash
# Opens the app in your browser. It is reachable from this computer only.
# The port must stay the same: the browser stores your tasks per address.
set -euo pipefail
PORT=8137
URL="http://localhost:$PORT/"
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)/app"
if curl -fsS --max-time 2 "${URL}config.js" 2>/dev/null | grep -q APP_NAME; then
  echo "Already running: $URL"
  xdg-open "$URL" >/dev/null 2>&1 || true
  exit 0
fi
echo "Running at $URL (Ctrl+C stops it, your tasks stay saved)"
(sleep 1; xdg-open "$URL" >/dev/null 2>&1 || true) &
exec python3 -m http.server "$PORT" --bind 127.0.0.1 --directory "$DIR"
