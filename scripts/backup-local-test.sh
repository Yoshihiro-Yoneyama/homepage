#!/usr/bin/env bash
# 外部へのバックアップの仕組みを、Mac の上で通しで確かめる。R2 の代わりに S3 互換の versitygw を使う。
# E2E の環境（記事 1 件と画像 1 枚）を残したまま、その DB と画像をバックアップし、検査し、復元の練習をする。
#
#   scripts/backup-local-test.sh
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
work="$(mktemp -d)"
gateway=homepage-backup-test-s3
access="test-$(openssl rand -hex 4)"
secret="$(openssl rand -hex 16)"
export COMPOSE_PROJECT_NAME=homepage-e2e
export COMPOSE_PROFILES=logs

cleanup() {
  docker rm --force "$gateway" > /dev/null 2>&1 || true
  docker volume rm homepage-backup-test-s3-data > /dev/null 2>&1 || true
  docker compose -p homepage-e2e -f "$root/docker-compose.yaml" -f "$root/e2e/compose.e2e.yaml" \
    --project-directory "$root" --env-file /dev/null down --volumes --remove-orphans > /dev/null 2>&1 || true
  rm -rf "$work"
}
trap cleanup EXIT

(cd "$root/e2e" && E2E_KEEP=1 npm test < /dev/null)

docker run --detach --name "$gateway" --publish 127.0.0.1:17070:7070 \
  --volume homepage-backup-test-s3-data:/data \
  versity/versitygw:v1.11.0 --access "$access" --secret "$secret" posix /data > /dev/null
until curl --silent --output /dev/null http://127.0.0.1:17070/; do
  sleep 1
done

openssl rand -hex 32 > "$work/restic-password"
chmod 600 "$work/restic-password"
cat > "$work/backup.env" <<CONFIG
RESTIC_REPOSITORY=s3:http://host.docker.internal:17070/homepage-backup-test
AWS_ACCESS_KEY_ID=$access
AWS_SECRET_ACCESS_KEY=$secret
RESTIC_PASSWORD_FILE=$work/restic-password
BACKUP_DIR=$work/dumps
IMAGES_VOLUME=homepage-e2e_images
RESTIC_HOST=homepage-test
CONFIG
chmod 600 "$work/backup.env"
export BACKUP_ENV_FILE="$work/backup.env"

locked_objects() {
  docker run --rm --volume homepage-backup-test-s3-data:/data:ro alpine:3.23 \
    sh -c 'cd /data/homepage-backup-test && find config keys data index snapshots -type f | sort'
}

"$root/scripts/backup-init.sh"
"$root/scripts/backup-offsite.sh"
locked_objects > "$work/before"
"$root/scripts/backup-offsite.sh"
locked_objects > "$work/after"
if [[ -n "$(comm -23 "$work/before" "$work/after")" ]]; then
  echo "バックアップが、R2 でロックする場所のファイルを消しました。ロックした R2 では失敗します" >&2
  comm -23 "$work/before" "$work/after" >&2
  exit 1
fi
"$root/scripts/backup-verify.sh"
"$root/scripts/restore-drill.sh" | tee "$work/drill.log"
grep -q 'image_rows=1 image_files=1 broken_images=0' "$work/drill.log"
echo "バックアップの通しの確認に成功しました"
