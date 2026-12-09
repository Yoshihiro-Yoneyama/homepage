#!/usr/bin/env bash
# 復元の練習。最新のバックアップを一時的な場所に戻し、使い捨ての PostgreSQL に読み込んで、中身を確かめる。
# 動いているサイトには触れない。月に 1 回、手で実行する。
#
#   sudo scripts/restore-drill.sh
set -euo pipefail
source "$(dirname "$0")/backup-common.sh"

load_config
postgres_image="$(sed -n 's/^ *image: *\(postgres:[^ ]*\).*/\1/p' "$PROJECT_DIR/docker-compose.yaml" | head -n 1)"
restore_dir="$(mktemp -d)"
container="homepage-restore-drill-$$"
cleanup() {
  docker rm --force "$container" > /dev/null 2>&1 || true
  rm -rf "$restore_dir"
}
trap cleanup EXIT

run_restic --mount="$restore_dir:/restore" restore latest --host "$RESTIC_HOST" --target /restore
dump="$restore_dir/backup/db/homepage.dump"
images="$restore_dir/backup/images"
test -s "$dump"

docker run --detach --name "$container" \
  --env POSTGRES_PASSWORD="$(openssl rand -hex 16)" --env POSTGRES_DB=drill \
  --volume "$dump:/drill/homepage.dump:ro" \
  "$postgres_image" > /dev/null
until docker exec "$container" pg_isready -U postgres -d drill > /dev/null 2>&1; do
  sleep 1
done
sleep 2
docker exec "$container" pg_restore -U postgres -d drill --no-owner --no-privileges --exit-on-error /drill/homepage.dump

query() {
  docker exec "$container" psql -U postgres -d drill -At -c "$1"
}
events="$(query 'SELECT count(*) FROM homepage_command.events')"
posts="$(query 'SELECT count(*) FROM homepage_query.posts')"
image_rows="$(query 'SELECT count(*) FROM homepage_image.images')"

image_files=0
broken=0
if [[ -d "$images" ]]; then
  while IFS= read -r -d '' file; do
    image_files=$((image_files + 1))
    name="$(basename "$file")"
    actual="$( (sha256sum "$file" 2>/dev/null || shasum -a 256 "$file") | cut -d ' ' -f 1)"
    if [[ "${name%.*}" != "$actual" ]]; then
      echo "中身がファイル名のハッシュと合いません: $name" >&2
      broken=$((broken + 1))
    fi
  done < <(find "$images" -type f \( -name '*.jpg' -o -name '*.png' \) -print0)
fi

echo "events=$events posts=$posts image_rows=$image_rows image_files=$image_files broken_images=$broken"
if [[ "$broken" -ne 0 || "$image_files" -lt "$image_rows" ]]; then
  echo "復元した画像に、壊れたものか足りないものがあります" >&2
  exit 1
fi
echo "復元の練習に成功しました"
