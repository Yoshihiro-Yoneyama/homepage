#!/usr/bin/env bash
# homepage の DB を pg_dump で 1 ファイルに書き出す。
# cron から毎日実行する想定。手動でも実行できる。
#
#   scripts/backup-db.sh
#
# 環境変数で変えられる値:
#   BACKUP_DIR  保存先(既定: ~/backups/homepage)
#   KEEP_DAYS   残す日数(既定: 14)
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
BACKUP_DIR="${BACKUP_DIR:-$HOME/backups/homepage}"
KEEP_DAYS="${KEEP_DAYS:-14}"

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"   # パスワード以外の中身(記事など)も読まれないよう、自分だけにする

file="$BACKUP_DIR/homepage-$(date +%Y%m%d-%H%M%S).dump"
tmp="$file.partial"
# 途中で失敗したときに、壊れたファイルを残さない
trap 'rm -f "$tmp"' EXIT

cd "$PROJECT_DIR"
# ユーザー名と DB 名は、db コンテナの中の環境変数(.env から渡されたもの)を使う。
# シングルクォートなので、$POSTGRES_USER などはコンテナの中で展開される。
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom' > "$tmp"

mv "$tmp" "$file"
chmod 600 "$file"

# KEEP_DAYS より古いバックアップを消す
find "$BACKUP_DIR" -name 'homepage-*.dump' -mtime +"$KEEP_DAYS" -delete

echo "$(date '+%F %T') backup written: $file ($(du -h "$file" | cut -f1))"
