#!/bin/sh
# rotate.sh を、日付と大きさを変えて確かめる。
#
#   traefik/access-log/rotate-test.sh
set -eu

rotate="$(dirname "$0")/rotate.sh"
work="$(mktemp -d)"
trap 'rm -r "$work"' EXIT
failures=0

at() {
  date -u -d "$1" +%s
}

line() {
  printf '{"ClientHost":"203.0.113.7","RequestPath":"%s","StartUTC":"%sT10:00:00.1Z"}\n' "$2" "$1"
}

run() {
  ACCESS_LOG_DIR="$dir" ACCESS_LOG_NOW="$(at "$1")" sh "$rotate"
}

begin() {
  dir="$work/$1"
  mkdir "$dir"
}

files() {
  find "$dir" -type f | sed 's|.*/||' | sort | tr '\n' ' ' | sed 's/ $//'
}

expect() {
  if [ "$2" = "$3" ]; then
    echo "ok   $1"
  else
    echo "FAIL $1: expected [$2], got [$3]" >&2
    failures=$((failures + 1))
  fi
}

begin same-day
line 2026-12-26 /first > "$dir/access.log"
run "2026-12-26 23:59:00"
expect "その日のうちは分けない" "access.log" "$(files)"

run "2026-12-27 00:00:30"
expect "日が変わったら、前の日のファイルに分ける" "access-20261226-000030.log access.log" "$(files)"
expect "分けたあとは、書いているファイルを空にする" "0" "$(stat -c %s "$dir/access.log")"

run "2027-01-24 23:59:00"
expect "30 日目が終わるまでは残す" "access-20261226-000030.log access.log" "$(files)"
run "2027-01-25 00:00:30"
expect "新しいアクセスがなくても、30 日を過ぎたら消す" "access.log" "$(files)"

begin stopped
{ line 2026-11-01 /old; line 2026-12-20 /recent; line 2026-12-26 /today; } > "$dir/access.log"
run "2026-12-26 12:00:00"
expect "止まっていたあいだの分も、リクエストの日で分けて、古い日だけを消す" \
  "access-20261220-120000.log access-20261226-120000.log access.log" "$(files)"

begin inode
line 2026-12-26 /before > "$dir/access.log"
exec 3>> "$dir/access.log"
run "2026-12-27 00:00:30"
line 2026-12-27 /after >&3
exec 3>&-
expect "Traefik が開いたままのファイルに、続きを書ける" "1" "$(grep -c /after "$dir/access.log")"

begin interrupted
line 2026-12-25 /left > "$dir/pending"
run "2026-12-26 12:00:00"
expect "途中で止まった分は、次に続きから分ける" "access-20261225-120000.log" "$(files)"

begin spoofed
line 2026-12-26 '\"StartUTC\":\"2030-01-01T' > "$dir/access.log"
run "2026-12-27 00:00:30"
expect "読者が送った文字の中の日付は使わない" "access-20261226-000030.log access.log" "$(files)"

begin broken
echo "broken" > "$dir/access.log"
run "2026-12-26 12:00:00"
expect "日付を読めない行は、その日の分にする" "access-20261226-120000.log access.log" "$(files)"

begin size
for day in 24 25 26; do
  line "2026-12-$day" "/$day" > "$dir/access-202612$day-000000.log"
done
size="$(stat -c %s "$dir/access-20261226-000000.log")"
ACCESS_LOG_TOTAL_BYTES=$((size * 2)) run "2026-12-26 12:00:00"
expect "全体の上限を超えたら、古い日から消す" "access-20261225-000000.log access-20261226-000000.log" "$(files)"

begin split
{ line 2026-12-26 /1; line 2026-12-26 /2; } > "$dir/access.log"
ACCESS_LOG_SPLIT_BYTES=10 run "2026-12-26 12:00:00"
expect "1 日の途中でも、大きくなったら分ける" "access-20261226-120000.log access.log" "$(files)"

if [ "$failures" -gt 0 ]; then
  echo "$failures 件失敗しました" >&2
  exit 1
fi
