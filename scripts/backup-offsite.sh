#!/usr/bin/env bash
# DB を pg_dump で書き出し、その DB のファイルと画像のボリュームを、restic で外部（R2）に暗号化して送る。
# root の cron から毎日実行する。設定は BACKUP_ENV_FILE（既定: /etc/homepage/backup.env）。
#
#   sudo scripts/backup-offsite.sh
set -euo pipefail
# shellcheck source-path=SCRIPTDIR source=backup-common.sh
source "$(dirname "$0")/backup-common.sh"

load_config
ping_healthcheck "$HEALTHCHECK_URL" /start
trap 'report_exit "$HEALTHCHECK_URL"' EXIT

BACKUP_DIR="$BACKUP_DIR" "$PROJECT_DIR/scripts/backup-db.sh"
dump="$(find "$BACKUP_DIR" -name 'homepage-*.dump' | sort | tail -n 1)"

if ! docker volume inspect "$IMAGES_VOLUME" > /dev/null 2>&1; then
  echo "画像のボリューム $IMAGES_VOLUME がありません。リポジトリの場所で docker compose up -d --build を実行してから、もう一度流してください" >&2
  exit 1
fi

run_restic \
  --mount="$dump:/backup/db/homepage.dump:ro" \
  --mount="$IMAGES_VOLUME:/backup/images:ro" \
  backup --host "$RESTIC_HOST" --tag daily /backup

run_restic forget --host "$RESTIC_HOST" --keep-daily 7 --keep-weekly 4 --keep-monthly 6 --prune

echo "$(date '+%F %T') off-site backup finished: $(basename "$dump") and volume $IMAGES_VOLUME"
