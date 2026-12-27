#!/bin/sh
# Traefik のアクセスログを日ごとのファイルに分け、30 日を過ぎたものを消す。1 分ごとに実行する。
#
#   access.log                     Traefik が今書いているファイル
#   access-<日付>-<分けた時刻>.log   分けたファイル。日付は、中の行のリクエストの日（UTC）
set -eu

dir="${ACCESS_LOG_DIR:-/var/log/traefik}"
retention_days="${ACCESS_LOG_RETENTION_DAYS:-30}"
split_bytes="${ACCESS_LOG_SPLIT_BYTES:-10485760}"
total_bytes="${ACCESS_LOG_TOTAL_BYTES:-209715200}"
now="${ACCESS_LOG_NOW:-$(date -u +%s)}"

current="$dir/access.log"
pending="$dir/pending"

day_of() {
  date -u -d "@$1" +%Y%m%d
}

today="$(day_of "$now")"
oldest="$(day_of $((now - (retention_days - 1) * 86400)))"

split_pending() {
  awk -v prefix="$dir/access-" -v suffix="-$(date -u -d "@$now" +%H%M%S).log" -v day="$today" '
    match($0, /"StartUTC":"[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T/) {
      found = substr($0, RSTART + 12, 10)
      gsub(/-/, "", found)
      day = found
    }
    { print >> (prefix day suffix) }
  ' "$pending"
  rm "$pending"
}

first_day() {
  head -n 1 "$current" | sed -n 's/.*"StartUTC":"\([0-9]*\)-\([0-9]*\)-\([0-9]*\)T.*/\1\2\3/p'
}

if [ -f "$pending" ]; then
  split_pending
fi

if [ -s "$current" ]; then
  if [ "$(first_day)" != "$today" ] || [ "$(stat -c %s "$current")" -gt "$split_bytes" ]; then
    cp "$current" "$pending.partial"
    mv "$pending.partial" "$pending"
    : > "$current"
    split_pending
  fi
fi

kept=0
find "$dir" -name 'access-*.log' | sort -r | while read -r file; do
  name="${file##*/access-}"
  kept=$((kept + $(stat -c %s "$file")))
  if [ "${name%%-*}" -lt "$oldest" ] || [ "$kept" -gt "$total_bytes" ]; then
    rm "$file"
  fi
done
