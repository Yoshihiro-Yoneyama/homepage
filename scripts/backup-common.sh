# shellcheck shell=bash
# backup-offsite.sh などから source して使う。単体では実行しない。

export PROJECT_DIR
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RESTIC_IMAGE="restic/restic:0.20.0@sha256:93999df80d4ac6cb148e82d2ef1fe6a81996f17ff535e772723538211b31555a"
BACKUP_ENV_FILE="${BACKUP_ENV_FILE:-/etc/homepage/backup.env}"

file_mode() {
  stat -c %a "$1" 2>/dev/null || stat -f %Lp "$1"
}

# 設定の名前だけを表示し、値は表示しない。ファイルの場所の代わりに秘密の値を書いてしまったときに、画面やログに出さないため
require_private_file() {
  local name="$1" path="$2"
  if [[ "$path" != /* || ! -f "$path" ]]; then
    echo "$name には、ファイルの場所を絶対パスで書きます（例: /etc/homepage/restic-password）。書いた場所にファイルがありません" >&2
    exit 1
  fi
  if [[ ! "$(file_mode "$path")" =~ ^[0-7]00$ ]]; then
    echo "$name のファイルは、持ち主だけが読める権限（600）にしてください" >&2
    exit 1
  fi
}

load_config() {
  require_private_file BACKUP_ENV_FILE "$BACKUP_ENV_FILE"
  # shellcheck source=/dev/null
  source "$BACKUP_ENV_FILE"
  : "${RESTIC_REPOSITORY:?RESTIC_REPOSITORY を設定してください}"
  : "${AWS_ACCESS_KEY_ID:?AWS_ACCESS_KEY_ID を設定してください}"
  : "${AWS_SECRET_ACCESS_KEY:?AWS_SECRET_ACCESS_KEY を設定してください}"
  : "${RESTIC_PASSWORD_FILE:?RESTIC_PASSWORD_FILE を設定してください}"
  if [[ "$RESTIC_REPOSITORY" == s3:http* && ! "$RESTIC_REPOSITORY" =~ ^s3:https?://[^/]+/[^/]+ ]]; then
    echo "RESTIC_REPOSITORY の末尾に、バケットの名前を付けてください（例: s3:https://<アカウント ID>.r2.cloudflarestorage.com/homepage-backup）" >&2
    exit 1
  fi
  require_private_file RESTIC_PASSWORD_FILE "$RESTIC_PASSWORD_FILE"
  BACKUP_DIR="${BACKUP_DIR:-/var/backups/homepage}"
  IMAGES_VOLUME="${IMAGES_VOLUME:-homepage_images}"
  RESTIC_HOST="${RESTIC_HOST:-homepage}"
  HEALTHCHECK_URL="${HEALTHCHECK_URL:-}"
  HEALTHCHECK_VERIFY_URL="${HEALTHCHECK_VERIFY_URL:-}"
  require_ping_url HEALTHCHECK_URL "$HEALTHCHECK_URL"
  require_ping_url HEALTHCHECK_VERIFY_URL "$HEALTHCHECK_VERIFY_URL"
  export RESTIC_REPOSITORY AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY
}

# restic は Docker のイメージで動かすので、ホストに入れなくてよい。追加のマウントは --mount= の形で先に渡す
run_restic() {
  local mounts=()
  while [[ "${1:-}" == --mount=* ]]; do
    mounts+=(--volume "${1#--mount=}")
    shift
  done
  docker run --rm \
    --env RESTIC_REPOSITORY --env AWS_ACCESS_KEY_ID --env AWS_SECRET_ACCESS_KEY \
    --env RESTIC_PASSWORD_FILE=/run/secrets/restic-password \
    --volume "$RESTIC_PASSWORD_FILE:/run/secrets/restic-password:ro" \
    --volume homepage-restic-cache:/root/.cache/restic \
    ${mounts[@]+"${mounts[@]}"} \
    "$RESTIC_IMAGE" "$@"
}

# Healthchecks.io に知らせる。URL がなければ何もしない。知らせられなくてもバックアップ自体は止めず、届かなかったことをログに残す
# 空なら知らせない。画面の URL（healthchecks.io/projects/...）を書いてしまうと、知らせが 404 で届かないので止める
require_ping_url() {
  local name="$1" url="$2"
  if [[ -n "$url" && "$url" != https://hc-ping.com/* ]]; then
    echo "$name には、チェックの画面に出ている Ping URL（https://hc-ping.com/ で始まるもの）を書いてください" >&2
    exit 1
  fi
}

# trap の EXIT で呼び、終了コードを Healthchecks.io に知らせる（0 なら成功、それ以外は失敗）
report_exit() {
  local status=$?
  ping_healthcheck "$1" "/$status"
}

ping_healthcheck() {
  local url="$1" suffix="${2:-}"
  if [[ -n "$url" ]]; then
    curl --silent --show-error --fail --max-time 10 --retry 5 --output /dev/null "$url$suffix" \
      || echo "$(date '+%F %T') Healthchecks.io への知らせが届きませんでした（${suffix:-/0}）" >&2
  fi
}
