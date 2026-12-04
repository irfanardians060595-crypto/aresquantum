#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
PORT="${PORT:-4173}"
while (echo >/dev/tcp/127.0.0.1/"$PORT") >/dev/null 2>&1; do
  PORT=$((PORT + 1))
  if [ "$PORT" -gt 4185 ]; then
    echo "No free port found between 4173 and 4185. Stop another Ares Quantum server and retry."
    exit 1
  fi
done
export PORT
echo "Ares Quantum is available at http://127.0.0.1:${PORT}"
node ares-server.mjs
