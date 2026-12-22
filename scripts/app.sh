#!/usr/bin/env bash
# =====================================================================
# app.sh
#
# 目的:
#   アプリ本体の起動・停止・ログ表示の入口です(Docker Compose 経由)。
#
# 使い方:
#   bash scripts/app.sh up      ビルドして起動し、healthcheck が通るまで待ちます
#   bash scripts/app.sh down    停止します
#   bash scripts/app.sh logs    ログを表示し続けます
#   bash scripts/app.sh ps      サービスの状態を表示します
#   bash scripts/app.sh test    scripts/test.sh を実行します
#
# 動作:
#   - Compose のエラーは握りつぶさず、そのまま表示します(原因を誤って伝えないためです)。
#   - up は `--wait` を付けます。healthcheck が通らなければ失敗します。
#   - Docker は本番用です。コンテナは、異常終了と Docker Engine の再起動で、起動し直します(compose.yaml の restart)。
#     make down(または Docker の停止)で止めたコンテナは、起動し直しません。
#
# 戻り値:
#   コマンドの終了コード / 1: 前提条件の不足 / 2: 使い方の誤り
# =====================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source-path=SCRIPTDIR
source "$SCRIPT_DIR/lib/common.sh"

# ---------------------------------------------------------------------
# require_docker: docker と docker compose(v2)が使えるかを確認します。
#   引数: なし
#   戻り値: 0 使える。使えない場合は、理由を出して終了コード1で終了します
# ---------------------------------------------------------------------
require_docker() {
  pt_has docker || pt_die 1 "docker が見つかりません。Docker を導入してください。"
  docker compose version >/dev/null 2>&1 ||
    pt_die 1 "docker compose(v2)が使えません。Docker Desktop または compose プラグインを導入してください。"
}

# ---------------------------------------------------------------------
# require_env: .env がなければ、setup.sh の実行を促して終了します。
#   引数: なし
#   戻り値: 0 ある。ない場合は終了コード1で終了します
# ---------------------------------------------------------------------
require_env() {
  [[ -f .env ]] || pt_die 1 ".env がありません。先に bash scripts/setup.sh を実行してください。"
}

# ---------------------------------------------------------------------
# usage: 使い方を出力します。
#   引数: なし
# ---------------------------------------------------------------------
usage() { echo "usage: bash scripts/app.sh {up|down|logs|ps|test}"; }

# ---------------------------------------------------------------------
# main: サブコマンドを振り分けます。
#   引数: $1 サブコマンド(省略時は help)
# ---------------------------------------------------------------------
main() {
  cd "$(pt_root)"
  local cmd="${1:-help}"
  case "$cmd" in
    up)
      require_docker
      require_env
      docker compose up --build --wait
      ;;
    down)
      require_docker
      docker compose down
      ;;
    logs)
      require_docker
      docker compose logs -f
      ;;
    ps)
      require_docker
      docker compose ps
      ;;
    test)
      bash scripts/test.sh
      ;;
    help | -h | --help)
      usage
      ;;
    *)
      usage >&2
      exit 2
      ;;
  esac
}

main "$@"
