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
E2E_BASE_URL="http://localhost:$E2E_HTTP_PORT" npx playwright test "$@"

statuses="$(mktemp -d)"
probes=()
for probe in 1 2 3 4; do
  (
    while :; do
      curl --silent --output /dev/null --write-out '%{http_code}\n' "http://localhost:$E2E_HTTP_PORT/api/posts" >> "$statuses/$probe"
      sleep 0.1
    done
  ) &
  probes+=($!)
done
COMPOSE_PROJECT_NAME="$project" COMPOSE_FILE="$root/docker-compose.yaml:$PWD/compose.e2e.yaml" COMPOSE_ENV_FILES=/dev/null \
  "$root/scripts/rolling-update.sh"
kill "${probes[@]}"
total="$(cat "$statuses"/* | wc -l | tr -d ' ')"
failed="$(cat "$statuses"/* | grep -cv '^200$' || true)"
restarted="$(docker ps --filter "label=com.docker.compose.project=$project" --filter "label=com.docker.compose.service=backend-a" --format '{{.RunningFor}}')"
echo "rolling update: $total requests during the update, $failed not 200 (backend-a started $restarted)"
if [[ "$failed" -ne 0 ]]; then
  cat "$statuses"/* | sort | uniq -c
  exit 1
fi
