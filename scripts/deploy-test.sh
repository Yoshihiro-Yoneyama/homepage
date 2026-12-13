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
run_plan $'backend/build.gradle.kts\nfrontend/package.json\nmonitoring/grafana/dashboards/homepage.json' > /dev/null < /dev/null
if [[ "${ran[*]}" == "rolling-update build-web recreate-grafana start-services" ]]; then
  echo "ok   入れ替えの途中で標準入力を読むコマンドがあっても、すべての手順を実行する"
else
  echo "FAIL 実行した手順: [${ran[*]}]" >&2
  failures=$((failures + 1))
fi

if (( failures > 0 )); then
  exit 1
fi
echo "scripts/deploy.sh の判断はすべて期待どおりです"
