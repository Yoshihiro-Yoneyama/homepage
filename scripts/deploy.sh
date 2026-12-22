#!/usr/bin/env bash
# Pi で git pull し、変わったものに合わせて必要なコンテナだけを入れ替える。DB には触らない。
#
#   scripts/deploy.sh             取り込んで入れ替える
#   scripts/deploy.sh --dry-run   取り込まずに、何をするかだけを表示する
#   scripts/deploy.sh --apply <コミット>   そのコミットからの変更を、もう一度当てる
set -euo pipefail

cd "$(dirname "$0")/.."
export COMPOSE_BAKE=false

REQUIRED_ENV=(POSTGRES_DB POSTGRES_USER POSTGRES_PASSWORD GRAFANA_ADMIN_PASSWORD NTFY_TOPIC)
UNTOUCHED_SERVICES=(db migrate backend-a backend-b)
ONE_OFF_SERVICES=(migrate)
HEALTH_TIMEOUT_SECONDS="${HEALTH_TIMEOUT_SECONDS:-180}"
ENV_FILE="${DEPLOY_ENV_FILE:-.env}"
DEPLOYED_REF="${DEPLOYED_REF:-refs/deploy/deployed}"

plan_actions() {
  local changed drifted="${1:-}"
  changed="$(cat)"
  matches() { grep -qE "$1" <<< "$changed"; }
  drifted_has() { grep -qxE "$1" <<< "$drifted"; }
  if matches '^(backend|migration)/|^docker-compose\.yaml$' || drifted_has 'backend-a|backend-b'; then echo rolling-update; fi
  if matches '^(frontend|web|api)/'; then echo build-web; fi
  if matches '^traefik/'; then echo recreate-traefik; fi
  if matches '^monitoring/prometheus/'; then echo recreate-prometheus; fi
  if matches '^monitoring/grafana/'; then echo recreate-grafana; fi
  if matches '^monitoring/loki/'; then echo recreate-loki; fi
  if matches '^monitoring/alloy/'; then echo recreate-alloy; fi
  echo start-services
}

describe() {
  case "$1" in
    rolling-update) echo "backend を 1 台ずつ入れ替える（マイグレーションも流す）: scripts/rolling-update.sh" ;;
    build-web) echo "画面をビルドして web を作り直す: docker compose up -d --no-deps --build web" ;;
    recreate-traefik) echo "Traefik の設定を読み直す: docker compose up -d --no-deps --force-recreate traefik" ;;
    recreate-prometheus) echo "Prometheus の設定を読み直す: docker compose up -d --no-deps --force-recreate prometheus" ;;
    recreate-grafana) echo "Grafana の設定を読み直す: docker compose up -d --no-deps --force-recreate grafana" ;;
    recreate-loki) echo "Loki が動いていれば、設定を読み直す: docker compose up -d --no-deps --force-recreate loki" ;;
    recreate-alloy) echo "Alloy が動いていれば、設定を読み直す: docker compose up -d --no-deps --force-recreate alloy" ;;
    start-services) echo "止まっているサービスと新しいサービスを起動する（DB と backend は除く）: docker compose up -d --no-deps <サービス>" ;;
  esac
}

drifted_services() {
  local service hash container running one_off
  while read -r service hash; do
    for one_off in "${ONE_OFF_SERVICES[@]}"; do
      [[ "$service" == "$one_off" ]] && continue 2
    done
    container="$(docker compose ps --all --quiet "$service" < /dev/null)"
    running=""
    if [[ -n "$container" ]]; then
      running="$(docker inspect -f '{{index .Config.Labels "com.docker.compose.config-hash"}}' "$container" < /dev/null)"
    fi
    [[ "$running" == "$hash" ]] || echo "$service"
  done < <(docker compose config --hash='*')
}

db_notice() {
  if grep -qx db <<< "$1"; then
    echo "注意: db のコンテナの設定が compose のファイルと違います。deploy.sh は db を作り直しません。時間のあるときに docker compose up -d --no-deps db で作り直してください（数秒、API が止まります）"
  fi
}

other_services() {
  local service untouched
  for service in $(docker compose config --services); do
    for untouched in "${UNTOUCHED_SERVICES[@]}"; do
      [[ "$service" == "$untouched" ]] && continue 2
    done
    echo "$service"
  done
}

recreate_if_running() {
  if [[ -n "$(docker compose ps --status running --quiet "$1" < /dev/null)" ]]; then
    docker compose up -d --no-deps --force-recreate "$1"
  else
    echo "$1 は止まっているので、作り直しません。次に起動したときに、新しい設定を読みます"
  fi
}

run_action() {
  case "$1" in
    rolling-update) scripts/rolling-update.sh ;;
    build-web) docker compose up -d --no-deps --build web ;;
    recreate-traefik) docker compose up -d --no-deps --force-recreate traefik ;;
    recreate-prometheus) docker compose up -d --no-deps --force-recreate prometheus ;;
    recreate-grafana) docker compose up -d --no-deps --force-recreate grafana ;;
    recreate-loki) recreate_if_running loki ;;
    recreate-alloy) recreate_if_running alloy ;;
    start-services)
      local services=() service
      while IFS= read -r service; do services+=("$service"); done < <(other_services)
      docker compose up -d --no-deps "${services[@]}"
      ;;
  esac
}

check_env() {
  local key missing=() required=("${REQUIRED_ENV[@]}")
  if [[ ! -f "$ENV_FILE" ]]; then
    echo "$ENV_FILE がありません。リポジトリの直下に作ってください（docs/raspberry-pi.md の「動かし方」）" >&2
    exit 1
  fi
  if grep -qE '^COMPOSE_PROFILES=([^#]*,)?public(,|$)' "$ENV_FILE"; then
    required+=(CLOUDFLARE_TUNNEL_TOKEN)
  fi
  for key in "${required[@]}"; do
    grep -qE "^${key}=.+" "$ENV_FILE" || missing+=("$key")
  done
  if (( ${#missing[@]} > 0 )); then
    echo "$ENV_FILE に次の値がありません: ${missing[*]}" >&2
    echo "書き方は docs/raspberry-pi.md の「動かし方」にあります。値は画面に出さずに書き足してください" >&2
    exit 1
  fi
  if [[ ! "$(stat -c %a "$ENV_FILE" 2>/dev/null || stat -f %Lp "$ENV_FILE")" =~ ^[0-7]00$ ]]; then
    echo "注意: $ENV_FILE はほかのユーザーからも読めます。chmod 600 $ENV_FILE で、持ち主だけが読めるようにしてください" >&2
  fi
}

deployed_commit() {
  git rev-parse --verify --quiet "$DEPLOYED_REF^{commit}" || git rev-parse HEAD
}

remember_deployed() {
  git update-ref "$DEPLOYED_REF" HEAD
}

require_clean_worktree() {
  if ! git diff --quiet || ! git diff --cached --quiet; then
    echo "Git で管理しているファイルに、手で変えたところがあります。git status で確かめ、元に戻してから実行してください" >&2
    exit 1
  fi
}

wait_until_healthy() {
  local deadline=$((SECONDS + HEALTH_TIMEOUT_SECONDS)) service state health pending active_services
  active_services="$(docker compose config --services < /dev/null)"
  while :; do
    pending=()
    while IFS=$'\t' read -r service state health; do
      [[ "$service" == migrate ]] && continue
      grep -qx -- "$service" <<< "$active_services" || continue
      if [[ "$state" != running || "$health" == starting || "$health" == unhealthy ]]; then
        pending+=("$service($state${health:+, $health})")
      fi
    done < <(docker compose ps --all --format '{{.Service}}\t{{.State}}\t{{.Health}}')
    if (( ${#pending[@]} == 0 )); then
      echo "$(date '+%F %T') すべてのサービスが動いています"
      return
    fi
    if (( SECONDS >= deadline )); then
      echo "$(date '+%F %T') 動いていないサービスがあります: ${pending[*]}" >&2
      exit 1
    fi
    sleep 5
  done
}

remove_unused_images() {
  echo "$(date '+%F %T') 使わなくなったイメージと、7 日より古いビルドのキャッシュを消す"
  docker image prune --force
  docker builder prune --force --filter until=168h
}

show_plan() {
  local changed="$1" drifted="$2" action
  if [[ -z "$changed" ]]; then
    echo "取り込む変更はありません"
  else
    echo "変わったファイル: $(wc -l <<< "$changed" | tr -d ' ') 個"
  fi
  if [[ -n "$drifted" ]]; then
    echo "compose のファイルと設定が違うコンテナ: $(tr '\n' ' ' <<< "$drifted")"
  fi
  echo "することの一覧:"
  while read -r action; do
    echo "  - $(describe "$action")"
  done < <(plan_actions "$drifted" <<< "$changed")
  db_notice "$drifted"
}

run_plan() {
  local actions=() action
  while IFS= read -r action; do actions+=("$action"); done < <(plan_actions "${2:-}" <<< "$1")
  for action in "${actions[@]}"; do
    echo "$(date '+%F %T') $(describe "$action")"
    run_action "$action"
  done
}

apply_changes() {
  local from="$1" changed drifted
  check_env
  changed="$(git diff --name-only "$from" HEAD)"
  drifted="$(drifted_services)"
  show_plan "$changed" "$drifted"
  run_plan "$changed" "$drifted"
  wait_until_healthy
  remember_deployed
  remove_unused_images
}

main() {
  case "${1:-}" in
    --dry-run)
      require_clean_worktree
      git fetch --quiet
      show_plan "$(git diff --name-only "$(deployed_commit)" "@{upstream}")" "$(drifted_services)"
      ;;
    --apply)
      apply_changes "${2:?--apply には、変更を数え始めるコミットを渡してください}"
      ;;
    "")
      require_clean_worktree
      local before
      before="$(deployed_commit)"
      git pull --ff-only
      exec scripts/deploy.sh --apply "$before"
      ;;
    *)
      echo "使い方: scripts/deploy.sh [--dry-run | --apply <コミット>]" >&2
      exit 1
      ;;
  esac
}

if [[ "${BASH_SOURCE[0]}" == "$0" ]]; then
  main "$@"
  exit
fi
