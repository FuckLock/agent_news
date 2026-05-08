#!/usr/bin/env bash
set -uo pipefail

main() {
  local script_dir project_root log_dir log_file payload max_chars

  script_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)" || return 0
  project_root="$(cd -- "$script_dir/../.." && pwd)" || return 0
  log_dir="${CODEX_HOOK_LOG_DIR:-$project_root/.codex-hook-logs}"
  log_file="$log_dir/events.jsonl"
  max_chars="${CODEX_HOOK_MAX_CHARS:-200000}"

  { mkdir -p "$log_dir"; } 2>/dev/null || return 0
  payload="$(cat || true)"

  if [[ "$max_chars" =~ ^[0-9]+$ ]] && [ "${#payload}" -gt "$max_chars" ]; then
    payload="${payload:0:max_chars}"$'\n{"hook_log_truncated":true}'
  fi

  if [ -n "$payload" ]; then
    { printf '%s\n' "$payload" >> "$log_file"; } 2>/dev/null || return 0
  else
    { printf '{}\n' >> "$log_file"; } 2>/dev/null || return 0
  fi
}

main || true
printf '{}\n'
