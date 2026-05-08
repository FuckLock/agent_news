#!/usr/bin/env bash
set -euo pipefail

input="$(cat || true)"
command="$(printf '%s' "$input" | jq -r '.tool_input.command // empty' 2>/dev/null || true)"

if ! printf '%s' "$command" | grep -qE '^(pnpm|npm|yarn)[[:space:]]+(run[[:space:]]+)?dev([[:space:]]|$)'; then
  exit 0
fi

occupied=""

for port in 3000 3001 4173 5173 8080; do
  pid="$(lsof -ti:"$port" 2>/dev/null | tr '\n' ' ' | sed 's/[[:space:]]*$//' || true)"
  if [ -n "$pid" ]; then
    occupied="${occupied}${port}:[${pid}] "
    if [ "${CODEX_KILL_DEV_PORTS:-}" = "1" ]; then
      kill -9 $pid 2>/dev/null || true
    fi
  fi
done

if [ -n "$occupied" ] && [ "${CODEX_KILL_DEV_PORTS:-}" != "1" ]; then
  printf 'Common dev port(s) already occupied: %s. Not killing processes; choose another port or stop them explicitly.\n' "$occupied" >&2
fi

exit 0
