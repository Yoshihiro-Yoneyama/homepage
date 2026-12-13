#!/usr/bin/env bash
# バックアップ先が壊れていないかを確かめる。中身の一部（既定 10%）を実際に読み、暗号とハッシュを検査する。
# root の cron から毎週実行する。
#
#   sudo scripts/backup-verify.sh
set -euo pipefail
# shellcheck source-path=SCRIPTDIR source=backup-common.sh
source "$(dirname "$0")/backup-common.sh"

load_config
ping_healthcheck "$HEALTHCHECK_VERIFY_URL" /start
trap 'report_exit "$HEALTHCHECK_VERIFY_URL"' EXIT

run_restic check --read-data-subset="${VERIFY_SUBSET:-10%}"
run_restic snapshots --host "$RESTIC_HOST" --latest 3
