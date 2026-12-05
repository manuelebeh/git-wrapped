#!/usr/bin/env bash
# Replaces the repository's labels with .github/labels.json:
# creates or updates every label in the file, deletes every label that is not in it.
# Usage: scripts/sync-labels.sh [owner/repo]   (defaults to the current repo)
set -euo pipefail

repo="${1:-$(gh repo view --json nameWithOwner --jq .nameWithOwner)}"
file="$(dirname "$0")/../.github/labels.json"

wanted="$(jq -r '.[].name' "$file")"

jq -c '.[]' "$file" | while read -r label; do
  name="$(jq -r .name <<<"$label")"
  gh label create "$name" --repo "$repo" --force \
    --color "$(jq -r .color <<<"$label")" \
    --description "$(jq -r .description <<<"$label")"
done

gh label list --repo "$repo" --limit 500 --json name --jq '.[].name' | while read -r name; do
  if ! grep -qxF "$name" <<<"$wanted"; then
    gh label delete "$name" --repo "$repo" --yes
  fi
done
