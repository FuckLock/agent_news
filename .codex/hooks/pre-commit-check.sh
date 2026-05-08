#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
project_dir="${CODEX_PROJECT_DIR:-$(cd "$script_dir/../.." && pwd)}"
input="$(cat || true)"
command="$(printf '%s' "$input" | jq -r '.tool_input.command // empty' 2>/dev/null || true)"

if ! printf '%s' "$command" | grep -qE '^git commit([[:space:]]|$)'; then
  exit 0
fi

tsconfig="$(find "$project_dir" -maxdepth 3 -name tsconfig.json -not -path '*/node_modules/*' -not -path '*/.next/*' 2>/dev/null | head -1)"

if [ -z "$tsconfig" ]; then
  exit 0
fi

project_code="$(dirname "$tsconfig")"
cd "$project_code"

if [ -x "./node_modules/.bin/tsc" ]; then
  tsc_cmd=(./node_modules/.bin/tsc --noEmit)
elif command -v npx >/dev/null 2>&1; then
  tsc_cmd=(npx --no-install tsc --noEmit)
else
  printf 'TypeScript project detected but neither local tsc nor npx is available; commit should be blocked.\n' >&2
  exit 2
fi

if ! output="$("${tsc_cmd[@]}" 2>&1)"; then
  printf 'TypeScript check failed; commit should be blocked.\n%s\n' "$output" >&2
  exit 2
fi

exit 0
