#!/usr/bin/env bash
# backend を 1 台ずつ新しいイメージに入れ替える。止めている台には Traefik がリクエストを送らないので、サイトは止まらない。
# web と traefik は入れ替えない（変えたときは docker compose up -d --no-deps --build web traefik）。
#
#   scripts/rolling-update.sh
set -euo pipefail

cd "$(dirname "$0")/.."
export COMPOSE_BAKE=false

docker compose build backend-a
docker compose run --rm migrate

for backend in backend-a backend-b; do
  docker compose up --detach --no-deps --force-recreate --wait "$backend"
  sleep "${TRAEFIK_SETTLE_SECONDS:-6}"
done

echo "$(date '+%F %T') rolling update finished"
