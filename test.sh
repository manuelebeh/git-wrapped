#!/usr/bin/env bash
# Format, lint, types and tests, in parallel. Prints nothing when everything passes; otherwise
# only the output of what failed, and exits 1. The build is not included: see `pnpm check`.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")" || exit 1

export NEXT_TELEMETRY_DISABLED=1 VITE_CONFIG_NATIVE_IGNORE_WARNING=true NO_COLOR=1
# An explicit template: on macOS, mktemp ignores TMPDIR without one, and agent sandboxes need it.
logs=$(mktemp -d "${TMPDIR:-/tmp}/test-sh.XXXXXX") || exit 1
trap 'rm -rf "$logs"' EXIT
trap 'kill $(jobs -p) 2>/dev/null; exit 130' INT TERM

names=()
pids=()
check() {
  local name=$1
  shift
  "$@" >"$logs/$name" 2>&1 &
  names+=("$name")
  pids+=("$!")
}

# card.test.tsx draws real PNGs and takes most of the time: it runs in two halves. The second
# pattern is the exact opposite of the first, so no test can fall between them.
card=src/components/card/card.test.tsx
half='every persona as a story card'

check biome pnpm exec biome ci .
check types pnpm typecheck
check tests pnpm exec vitest run --exclude "**/${card##*/}"
check card-1 pnpm exec vitest run "$card" -t "$half"
check card-2 pnpm exec vitest run "$card" -t "^(?!.*$half)"

failed=0
for i in "${!pids[@]}"; do
  if ! wait "${pids[$i]}"; then
    failed=1
    printf '\n=== FAILED: %s\n' "${names[$i]}"
    tail -n 120 "$logs/${names[$i]}"
  fi
done
exit "$failed"
