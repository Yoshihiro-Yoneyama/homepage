#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
root="$(cd .. && pwd)"
project=homepage-e2e
compose=(docker compose -p "$project" -f "$root/docker-compose.yaml" -f compose.e2e.yaml --project-directory "$root" --env-file /dev/null)

export COMPOSE_BAKE=false
export COMPOSE_PROFILES=logs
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
GRAFANA_ADMIN_PASSWORD="$(openssl rand -hex 16)"
export GRAFANA_ADMIN_PASSWORD
export E2E_GRAFANA_PORT="${E2E_GRAFANA_PORT:-13000}"
export NTFY_SERVER=http://ntfy
NTFY_TOPIC="alerts-$(openssl rand -hex 8)"
export NTFY_TOPIC

dump_logs_pipeline() {
  echo "::group::diagnostics: Alloy and Loki"
  docker info --format 'docker {{.ServerVersion}}, storage {{.Driver}}, root {{.DockerRootDir}}, log driver {{.LoggingDriver}}' || true
  df -h / || true
  "${compose[@]}" ps --all --format '{{.Service}} {{.ID}} {{.Status}}' || true
  echo "--- log files Alloy can see"
  "${compose[@]}" exec -T alloy sh -c 'ls -l /var/lib/docker/containers/*/*-json.log' || true
  echo "--- alloy"
  "${compose[@]}" logs --no-color --timestamps alloy || true
  echo "--- loki"
  "${compose[@]}" logs --no-color --timestamps loki || true
  echo "::endgroup::"
}

cleanup() {
  local status=$?
  if [[ "$status" -ne 0 ]]; then
    dump_logs_pipeline
  fi
  if [[ "${E2E_KEEP:-}" != "1" ]]; then
    "${compose[@]}" down --volumes --remove-orphans
  fi
}
trap cleanup EXIT

"${compose[@]}" down --volumes --remove-orphans

"${compose[@]}" up --detach --build --wait

all_targets_up() {
  python3 -c 'import json,sys; t=json.load(sys.stdin)["data"]["activeTargets"]; sys.exit(0 if len(t) == 5 and all(x["health"] == "up" for x in t) else 1)' <<< "$1"
}

check_monitoring() {
  local targets=""
  for _ in $(seq 1 18); do
    targets="$("${compose[@]}" exec -T prometheus wget -q -O - http://localhost:9090/api/v1/targets)"
    if all_targets_up "$targets"; then
      break
    fi
    sleep 5
  done
  python3 -c 'import json,sys; [print("prometheus target", x["labels"]["job"], x["labels"]["instance"], x["health"]) for x in json.load(sys.stdin)["data"]["activeTargets"]]' <<< "$targets"
  if ! all_targets_up "$targets"; then
    echo "Prometheus could not scrape every target" >&2
    exit 1
  fi
  if grep -q "jvm_memory_used_bytes" <<< "$(curl --silent "http://localhost:$E2E_HTTP_PORT/actuator/prometheus")"; then
    echo "the backend metrics are reachable from outside" >&2
    exit 1
  fi
  local grafana="http://localhost:$E2E_GRAFANA_PORT"
  curl --silent --fail --user "admin:$GRAFANA_ADMIN_PASSWORD" "$grafana/api/datasources/uid/prometheus/health" > /dev/null
  curl --silent --fail --user "admin:$GRAFANA_ADMIN_PASSWORD" "$grafana/api/dashboards/uid/homepage" > /dev/null
  local unhealthy_rules
  unhealthy_rules="$(curl --silent --fail --user "admin:$GRAFANA_ADMIN_PASSWORD" "$grafana/api/prometheus/grafana/api/v1/rules" \
    | python3 -c 'import json,sys; r=[x for g in json.load(sys.stdin)["data"]["groups"] for x in g["rules"]]; print(4 - sum(x["health"] == "ok" for x in r))')"
  if [[ "$unhealthy_rules" != "0" ]]; then
    echo "Grafana did not load the 4 alert rules or could not evaluate them" >&2
    exit 1
  fi
  if ! curl --silent --fail --user "admin:$GRAFANA_ADMIN_PASSWORD" "$grafana/api/frontend/settings" \
    | python3 -c 'import json,sys; sys.exit(0 if json.load(sys.stdin)["featureToggles"].get("alertingSaveStatePeriodic") else 1)'; then
    echo "Grafana saves the alert state on every evaluation (alertingSaveStatePeriodic is off)" >&2
    exit 1
  fi
  if curl --silent --fail "$grafana/api/dashboards/uid/homepage" > /dev/null; then
    echo "Grafana answered without a login" >&2
    exit 1
  fi
  local services=""
  for _ in $(seq 1 12); do
    services="$("${compose[@]}" exec -T prometheus wget -q -O - http://loki:3100/loki/api/v1/label/service/values)"
    if python3 -c 'import json,sys; v=set(json.load(sys.stdin).get("data") or []); sys.exit(0 if {"backend-a", "backend-b", "traefik", "web"} <= v else 1)' <<< "$services"; then
      break
    fi
    sleep 5
  done
  echo "loki services: $services"
  if ! python3 -c 'import json,sys; v=set(json.load(sys.stdin).get("data") or []); sys.exit(0 if {"backend-a", "backend-b", "traefik", "web"} <= v else 1)' <<< "$services"; then
    echo "Loki did not receive logs from every service" >&2
    exit 1
  fi
  echo "monitoring: every target is up, metrics stay inside, Grafana needs a login, logs reach Loki"
}
check_monitoring
E2E_BASE_URL="http://localhost:$E2E_HTTP_PORT" npx playwright test "$@"

probe_rolling_update() {
  local statuses probes=() status=0 total failed
  statuses="$(mktemp -d)"
  update_log="$statuses/rolling-update.log"
  for probe in 1 2 3 4; do
    (
      while :; do
        curl --silent --output /dev/null --write-out '%{http_code}\n' "http://localhost:$E2E_HTTP_PORT/api/posts" >> "$statuses/$probe"
        sleep 0.1
      done
    ) &
    probes+=($!)
  done
  COMPOSE_PROJECT_NAME="$project" COMPOSE_FILE="$1" COMPOSE_ENV_FILES=/dev/null "$root/scripts/rolling-update.sh" 2>&1 | tee "$update_log" || status=$?
  kill "${probes[@]}"
  total="$(cat "$statuses"/[0-9] | wc -l | tr -d ' ')"
  failed="$(cat "$statuses"/[0-9] | grep -cv '^200$' || true)"
  echo "$total requests during the update, $failed not 200"
  if [[ "$failed" -ne 0 ]]; then
    cat "$statuses"/[0-9] | sort | uniq -c
    exit 1
  fi
  return "$status"
}

backend_images() {
  local service
  for service in backend-a backend-b; do
    docker inspect --format '{{.Image}} {{.State.Status}}' "$("${compose[@]}" ps --all --quiet "$service")"
  done
}

notifications() {
  "${compose[@]}" exec -T prometheus wget -q -O - "http://ntfy/$NTFY_TOPIC/json?poll=1"
}

check_projection_alert() {
  # $POSTGRES_USER などは db コンテナの中の sh が展開する。
  # shellcheck disable=SC2016
  "${compose[@]}" exec -T db sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' > /dev/null <<'SQL'
update homepage_query.projection_checkpoints set failed_at = now(), failure = 'e2e' where name = 'posts_v2';
SQL
  for _ in $(seq 1 24); do
    if grep -q "異常：プロジェクションが止まった" <<< "$(notifications)"; then
      echo "alert: ntfy received the halted projection notification"
      return
    fi
    sleep 10
  done
  echo "no notification arrived for the halted projection" >&2
  exit 1
}

echo "rolling update:"
probe_rolling_update "$root/docker-compose.yaml:$PWD/compose.e2e.yaml"
restarted="$(docker ps --filter "label=com.docker.compose.project=$project" --filter "label=com.docker.compose.service=backend-a" --format '{{.RunningFor}}')"
echo "backend-a started $restarted"

for failing in A B; do
  echo "rolling update where backend-$failing fails to start:"
  before="$(backend_images)"
  export E2E_FAIL_BACKEND_A=false E2E_FAIL_BACKEND_B=false "E2E_FAIL_BACKEND_$failing=true"
  if probe_rolling_update "$root/docker-compose.yaml:$PWD/compose.e2e.yaml:$PWD/compose.broken-backend.yaml"; then
    echo "the rolling update did not fail" >&2
    exit 1
  fi
  if ! grep -q "前のイメージに戻しました" "$update_log"; then
    echo "the rolling update failed without rolling back" >&2
    exit 1
  fi
  after="$(backend_images)"
  if [[ "$before" != "$after" ]]; then
    printf 'backends did not return to the previous image\nbefore:\n%s\nafter:\n%s\n' "$before" "$after" >&2
    exit 1
  fi
  echo "rolled back to the previous image"
done

echo "alert when the projection halts:"
check_projection_alert
