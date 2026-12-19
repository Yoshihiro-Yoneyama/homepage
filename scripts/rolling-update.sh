#!/usr/bin/env bash
# backend を 1 台ずつ新しいイメージに入れ替える。止めている台には Traefik がリクエストを送らないので、サイトは止まらない。
# 新しい backend が healthy にならなければ、入れ替えた台を前のイメージに戻して失敗で終わる。マイグレーションは戻さない。
# web と traefik は入れ替えない（変えたときは docker compose up -d --no-deps --build web traefik）。
#
#   scripts/rolling-update.sh
set -euo pipefail

cd "$(dirname "$0")/.."
export COMPOSE_BAKE=false
image="$(docker compose config | awk '/^  backend-a:$/{f=1;next} f&&/^  [^ ]/{exit} f&&/^    image: /{print $2;exit}')"
[[ -n "$image" ]] || { echo "backend-a のイメージ名を docker compose config から読めませんでした" >&2; exit 1; }
wait_timeout="${BACKEND_WAIT_TIMEOUT_SECONDS:-300}"
settle="${TRAEFIK_SETTLE_SECONDS:-6}"

replace() {
  docker compose up --detach --no-deps --force-recreate --wait --wait-timeout "$wait_timeout" "$1"
}

running="$(docker compose ps --quiet backend-a)"
previous=""
if [[ -n "$running" ]]; then
  previous="$(docker inspect --format '{{.Image}}' "$running")"
  docker tag "$previous" "$image:previous"
fi

roll_back() {
  if [[ -z "$previous" ]]; then
    echo "$(date '+%F %T') 戻す前のイメージがありません。backend を直してから、もう一度実行してください" >&2
    exit 1
  fi
  echo "$(date '+%F %T') $1 が healthy にならなかったので、前のイメージに戻します" >&2
  docker tag "$previous" "$image"
  for backend in "$@"; do
    replace "$backend"
    sleep "$settle"
  done
  echo "$(date '+%F %T') 前のイメージに戻しました。マイグレーションは戻していません" >&2
  exit 1
}

docker compose build backend-a
docker compose run --rm --no-deps migrate < /dev/null

replaced=()
for backend in backend-a backend-b; do
  if ! replace "$backend"; then
    roll_back "$backend" ${replaced[@]+"${replaced[@]}"}
  fi
  replaced=("$backend" ${replaced[@]+"${replaced[@]}"})
  sleep "$settle"
done

echo "$(date '+%F %T') rolling update finished"
