#!/usr/bin/env bash
# =====================================================================
# build_site.sh
#
# 目的:
#   GitHub Pages に置く静的サイトを、_site/ に作ります。
#
# 使い方:
#   bash scripts/build_site.sh
#   できた _site/index.html を開くと、そのまま確かめられます
#
# 動作:
#   _site/       紹介ページ(pages/ の中身)
#   _site/app/   アプリの静的サイト版(API を使いません)
#
# 戻り値:
#   0: 完了 / 0以外: 依存の導入かビルドの失敗
# =====================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source-path=SCRIPTDIR
source "$SCRIPT_DIR/lib/common.sh"

main() {
  cd "$(pt_root)"
  pt_has_npm || pt_die 1 "uv が見つかりません。導入: https://docs.astral.sh/uv/getting-started/installation/(Node.js の npm でも代用できます)"
  pt_npm --prefix frontend ci --no-fund --no-audit
  pt_npm --prefix frontend run build:pages
  rm -rf _site
  mkdir _site
  cp -R pages/. _site/
  cp -R frontend/dist-pages _site/app
  pt_info "作成: _site/(_site/index.html を開くと、そのまま確かめられます)"
}

main
