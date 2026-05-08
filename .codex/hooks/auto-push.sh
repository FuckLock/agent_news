#!/usr/bin/env bash
set -euo pipefail

input="$(cat || true)"
exit_code="$(printf '%s' "$input" | jq -r '.tool_exit_code // .exit_code // "1"' 2>/dev/null || printf '1')"
command="$(printf '%s' "$input" | jq -r '.tool_input.command // empty' 2>/dev/null || true)"

if ! printf '%s' "$command" | grep -qE '^git commit([[:space:]]|$)'; then
  exit 0
fi

if [ "${CODEX_AUTO_PUSH:-}" != "1" ]; then
  exit 0
fi

if [ "$exit_code" = "0" ]; then
  git push 2>&1 || true
fi

exit 0
