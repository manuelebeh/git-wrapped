#!/usr/bin/env bash
# Runs on the server, sent over SSH by .github/workflows/deploy.yml:
#   bash -s -- <image@sha256:digest> < infra/deploy.sh
# Starts that image and waits for its health check. On failure, puts the previous one back.
set -euo pipefail

image=${1:?usage: deploy.sh <image@sha256:digest>}
cd /srv/apps/git-wrapped

override=docker-compose.override.yml
previous=$override.previous

start() { docker compose up -d --wait --wait-timeout 90; }

# Keep what runs now, with its compose file, to roll back to.
if [ -f "$override" ]; then
  cp "$override" "$previous"
  cp docker-compose.yml docker-compose.yml.previous
fi

mv docker-compose.yml.new docker-compose.yml
printf 'services:\n  web:\n    image: %s\n' "$image" > "$override"

if docker compose pull -q && start; then
  echo "Deployed $image"
  exit 0
fi

echo "Deploy failed" >&2
docker compose logs --tail 50 web >&2 || true
if [ -f "$previous" ]; then
  cp "$previous" "$override"
  cp docker-compose.yml.previous docker-compose.yml
  start && echo "Rolled back to the previous image" >&2
else
  docker compose down
  rm -f "$override"
fi
exit 1
