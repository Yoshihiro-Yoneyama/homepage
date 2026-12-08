#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
root="$(cd .. && pwd)"
project=homepage-e2e
compose=(docker compose -p "$project" -f "$root/docker-compose.yaml" -f compose.e2e.yaml --project-directory "$root" --env-file /dev/null)

export COMPOSE_BAKE=false
export E2E_HTTP_PORT="${E2E_HTTP_PORT:-18080}"
export POSTGRES_DB=homepage
export POSTGRES_USER=homepage
POSTGRES_PASSWORD="$(openssl rand -hex 16)"
export POSTGRES_PASSWORD
export ADMIN_LOGIN_ID=e2e-admin
E2E_ADMIN_PASSWORD="$(openssl rand -hex 16)"
export E2E_ADMIN_PASSWORD
ADMIN_PASSWORD_HASH="{bcrypt}$(docker run --rm httpd:2.4-alpine htpasswd -nbBC 10 "" "$E2E_ADMIN_PASSWORD" | tr -d ':\n')"
export ADMIN_PASSWORD_HASH

cleanup() {
  if [[ "${E2E_KEEP:-}" != "1" ]]; then
    "${compose[@]}" down --volumes --remove-orphans
  fi
}
trap cleanup EXIT

"${compose[@]}" down --volumes --remove-orphans

"${compose[@]}" up --detach --build --wait

for _ in $(seq 1 60); do
  if curl --silent --fail --output /dev/null "http://localhost:$E2E_HTTP_PORT/api/posts"; then
    break
  fi
  sleep 2
done
curl --silent --fail --output /dev/null "http://localhost:$E2E_HTTP_PORT/api/posts"
E2E_BASE_URL="http://localhost:$E2E_HTTP_PORT" npx playwright test "$@"
