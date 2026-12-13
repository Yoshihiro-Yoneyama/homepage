#!/usr/bin/env bash
# バックアップ先（restic のリポジトリ）を初めて作る。最初に 1 回だけ実行する。
#
#   sudo scripts/backup-init.sh
set -euo pipefail
# shellcheck source-path=SCRIPTDIR source=backup-common.sh
source "$(dirname "$0")/backup-common.sh"

load_config
run_restic init
echo "リポジトリを作りました。$RESTIC_PASSWORD_FILE のパスワードを、パスワード管理ソフトにも控えてください。なくすと復元できません。"
