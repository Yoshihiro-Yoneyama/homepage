#!/usr/bin/env bash
# scripts/deploy.sh の、変わったファイルから実行するものを決める部分を確かめる。
#
#   scripts/deploy-test.sh
set -euo pipefail

# shellcheck source-path=SCRIPTDIR source=deploy.sh
source "$(dirname "$0")/deploy.sh"

failures=0

expect_plan() {
  local name="$1" changed="$2" expected="$3" actual
  actual="$(plan_actions <<< "$changed" | tr '\n' ' ' | sed 's/ $//')"
  if [[ "$actual" == "$expected" ]]; then
    echo "ok   $name"
  else
    echo "FAIL $name: expected [$expected], got [$actual]" >&2
    failures=$((failures + 1))
  fi
}

expect_plan "変更がない" "" "start-services"
expect_plan "README だけ" $'README.md\ndocs/raspberry-pi.md\nmonitoring/README.md' "start-services"
expect_plan "E2E とバックアップのスクリプトだけ" $'e2e/scripts/run.sh\nscripts/backup-offsite.sh' "start-services"
expect_plan "backend のコード" "backend/src/main/java/yoneyama/dev/homepage/HomepageApplication.java" "rolling-update start-services"
expect_plan "マイグレーション" "migration/sql/V11__add_column.sql" "rolling-update start-services"
expect_plan "compose のファイル" "docker-compose.yaml" "rolling-update start-services"
expect_plan "画面のコード" "frontend/src/app/root.tsx" "build-web start-services"
expect_plan "nginx の設定" "web/conf/default.conf" "build-web start-services"
expect_plan "API の仕様書（画面の型が変わる）" "api/openapi.json" "build-web start-services"
expect_plan "Traefik の設定" "traefik/dynamic.yml" "recreate-traefik start-services"
expect_plan "Prometheus の設定" "monitoring/prometheus/prometheus.yml" "recreate-prometheus start-services"
expect_plan "Grafana の設定" "monitoring/grafana/provisioning/alerting/alert-rules.yml" "recreate-grafana start-services"
expect_plan "Loki の設定" "monitoring/loki/loki.yml" "recreate-loki start-services"
expect_plan "Alloy の設定" "monitoring/alloy/config.alloy" "recreate-alloy start-services"
expect_plan "いくつも変わったときは、backend から順に" $'traefik/traefik.yml\nfrontend/package.json\nbackend/build.gradle.kts\nmonitoring/grafana/dashboards/homepage.json' \
  "rolling-update build-web recreate-traefik recreate-grafana start-services"

ran=()
run_action() {
  cat > /dev/null
  ran+=("$1")
}
describe() { :; }
# run_plan は deploy.sh で定義済み。下で apply_changes を確かめるために差し替えているのを、後で定義していると誤って判定される。
# shellcheck disable=SC2218
run_plan $'backend/build.gradle.kts\nfrontend/package.json\nmonitoring/grafana/dashboards/homepage.json' > /dev/null < /dev/null
if [[ "${ran[*]}" == "rolling-update build-web recreate-grafana start-services" ]]; then
  echo "ok   入れ替えの途中で標準入力を読むコマンドがあっても、すべての手順を実行する"
else
  echo "FAIL 実行した手順: [${ran[*]}]" >&2
  failures=$((failures + 1))
fi

expect_drift_plan() {
  local name="$1" drifted="$2" expected="$3" actual
  actual="$(plan_actions "$drifted" <<< "" | tr '\n' ' ' | sed 's/ $//')"
  if [[ "$actual" == "$expected" ]]; then
    echo "ok   $name"
  else
    echo "FAIL $name: expected [$expected], got [$actual]" >&2
    failures=$((failures + 1))
  fi
}

expect_drift_plan "手で git pull したあと、backend の設定が compose と違う" "backend-a" "rolling-update start-services"
expect_drift_plan "web の設定だけが違う（起動し直すときに作り直される）" "web" "start-services"
expect_drift_plan "db の設定が違っても、db には触らない" "db" "start-services"

if [[ "$(db_notice "db")" == 注意:* && -z "$(db_notice "web")" ]]; then
  echo "ok   db の設定が違うときだけ、手で作り直すよう知らせる"
else
  echo "FAIL db の知らせ" >&2
  failures=$((failures + 1))
fi

docker() {
  case "$*" in
    "compose config --hash=*") printf 'backend-a same\nmigrate new\nweb new\ndb same\ngrafana new\n' ;;
    "compose ps --all --quiet grafana") ;;
    "compose ps --all --quiet "*) cat > /dev/null; echo "container-${*##* }" ;;
    "inspect "*) cat > /dev/null; if [[ "$*" == *container-web ]]; then echo old; else echo same; fi ;;
  esac
}
if [[ "$(drifted_services | tr '\n' ' ')" == "web grafana " ]]; then
  echo "ok   設定の違うコンテナと、まだないコンテナを、すべて見つける（毎回作り直す migrate は比べない）"
else
  echo "FAIL 設定の違うコンテナ: [$(drifted_services | tr '\n' ' ')]" >&2
  failures=$((failures + 1))
fi
unset -f docker

expect_env() {
  local name="$1" content="$2" expected="$3" file actual
  file="$(mktemp)"
  printf '%s\n' "$content" > "$file"
  chmod 600 "$file"
  actual="$(if (ENV_FILE="$file"; check_env) 2>&1; then echo ok; fi)"
  rm -f "$file"
  if [[ "$actual" == *"$expected"* ]]; then
    echo "ok   $name"
  else
    echo "FAIL $name: expected [$expected], got [$actual]" >&2
    failures=$((failures + 1))
  fi
}

base_env=$'POSTGRES_DB=d\nPOSTGRES_USER=u\nPOSTGRES_PASSWORD=p\nGRAFANA_ADMIN_PASSWORD=g\nNTFY_TOPIC=t'
expect_env "公開しないときは、トンネルの鍵がなくてよい" "$base_env" "ok"
expect_env "公開するときは、トンネルの鍵がないと止まる" "$base_env"$'\nCOMPOSE_PROFILES=public' "CLOUDFLARE_TUNNEL_TOKEN"
expect_env "ほかの profile と並べても、公開と分かる" "$base_env"$'\nCOMPOSE_PROFILES=debug,public' "CLOUDFLARE_TUNNEL_TOKEN"
expect_env "公開するときに鍵があれば進む" "$base_env"$'\nCOMPOSE_PROFILES=public\nCLOUDFLARE_TUNNEL_TOKEN=x' "ok"

docker() {
  case "$*" in
    "compose ps --status running --quiet loki") cat > /dev/null; echo container-loki ;;
    "compose ps --status running --quiet alloy") cat > /dev/null ;;
    "compose up -d --no-deps --force-recreate "*) echo "recreated ${!#}" ;;
  esac
}
if [[ "$(recreate_if_running loki)" == "recreated loki" && "$(recreate_if_running alloy)" == *"止まっているので"* ]]; then
  echo "ok   ログの仕組みは、動いているときだけ作り直す（止めているものを起動しない）"
else
  echo "FAIL ログの仕組みの作り直し: loki [$(recreate_if_running loki)]、alloy [$(recreate_if_running alloy)]" >&2
  failures=$((failures + 1))
fi
unset -f docker

docker() {
  case "$*" in
    "compose config --services") printf 'web\ngrafana\n' ;;
    "compose ps --all --format "*) printf 'web\trunning\thealthy\ngrafana\t%s\t\nloki\texited\t\nalloy\texited\t\n' "$grafana_state" ;;
  esac
}
grafana_state=running
healthy="$(HEALTH_TIMEOUT_SECONDS=0 wait_until_healthy 2>&1)" || true
grafana_state=exited
unhealthy="$( (HEALTH_TIMEOUT_SECONDS=0 wait_until_healthy) 2>&1)" || true
if [[ "$healthy" == *"すべてのサービスが動いています"* && "$unhealthy" == *"grafana(exited)"* && "$unhealthy" != *loki* ]]; then
  echo "ok   動いているか確かめるのは、今の profile のサービスだけ（stop で止めた loki と alloy は数えない）"
else
  echo "FAIL 動いているかの確認: 動くとき [$healthy]、grafana が止まったとき [$unhealthy]" >&2
  failures=$((failures + 1))
fi
unset -f docker

repo="$(mktemp -d)"
commit_in_repo() {
  git -C "$repo" -c user.name=deploy-test -c user.email=deploy-test@example.invalid commit --quiet --allow-empty -m "$1"
  git -C "$repo" rev-parse HEAD
}
git -C "$repo" init --quiet
first="$(commit_in_repo first)"
second="$(commit_in_repo second)"

without_record="$(cd "$repo" && deployed_commit)"
git -C "$repo" update-ref "$DEPLOYED_REF" "$first"
with_record="$(cd "$repo" && deployed_commit)"
if [[ "$without_record" == "$second" && "$with_record" == "$first" ]]; then
  echo "ok   入れ替えを終えたコミットの記録があればそこから、なければ今のコミットから数える"
else
  echo "FAIL 数え始めるコミット: 記録なし [$without_record]、記録あり [$with_record]" >&2
  failures=$((failures + 1))
fi

check_env() { :; }
drifted_services() { :; }
show_plan() { :; }
run_plan() { :; }
remove_unused_images() { echo removed; }
wait_until_healthy() { exit 1; }
after_failure="$(cd "$repo" && apply_changes "$first")" || true
recorded_after_failure="$(git -C "$repo" rev-parse "$DEPLOYED_REF")"
wait_until_healthy() { :; }
after_success="$(cd "$repo" && apply_changes "$first")"
recorded_after_success="$(git -C "$repo" rev-parse "$DEPLOYED_REF")"
rm -rf "$repo"
if [[ -z "$after_failure" && "$after_success" == removed ]]; then
  echo "ok   古いイメージを消すのは、すべてのサービスが動いたあとだけ（失敗したときは調べられるように残す）"
else
  echo "FAIL 古いイメージを消す時機: 失敗のとき [$after_failure]、成功のとき [$after_success]" >&2
  failures=$((failures + 1))
fi
if [[ "$recorded_after_failure" == "$first" && "$recorded_after_success" == "$second" ]]; then
  echo "ok   入れ替えを終えたコミットを記録するのは、すべてのサービスが動いたあとだけ（途中で止まったら、次は同じ差から当て直す）"
else
  echo "FAIL 記録したコミット: 失敗のあと [$recorded_after_failure]、成功のあと [$recorded_after_success]" >&2
  failures=$((failures + 1))
fi

if (( failures > 0 )); then
  exit 1
fi
echo "scripts/deploy.sh の判断はすべて期待どおりです"
