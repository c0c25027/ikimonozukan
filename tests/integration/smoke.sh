#!/usr/bin/env bash
# =====================================================================
# smoke.sh
#
# 目的:
#   起動中のアプリ(完全版)に対して、主要な経路が動くことを確認します。
#
# 使い方:
#   bash scripts/app.sh up && bash scripts/test.sh --smoke
#   BASE_URL=http://127.0.0.1:9000 bash tests/integration/smoke.sh
#
# 環境変数:
#   BASE_URL  確認先(既定は http://127.0.0.1:${APP_PORT:-8000})
#
# 戻り値:
#   0: すべて成功 / 1: 失敗
# =====================================================================
set -euo pipefail

BASE_URL="${BASE_URL:-http://127.0.0.1:${APP_PORT:-8000}}"
FAILED=0

# ---------------------------------------------------------------------
# check: 要求を送り、状態コードと本文の一部を確認します。
#   引数: $1 説明 / $2 期待する状態コード / $3 本文に含まれるべき文字列 / $4以降 curl の引数
#   動作: 失敗しても止めず、FAILED を増やします
# ---------------------------------------------------------------------
check() {
  local name="$1" want_code="$2" want_text="$3"
  shift 3
  local out code body
  out="$(curl -sS -m 10 -w '\n%{http_code}' "$@" 2>&1)" || true
  code="${out##*$'\n'}"
  body="${out%$'\n'*}"
  if [[ "$code" == "$want_code" && "$body" == *"$want_text"* ]]; then
    echo "  ok: ${name}"
  else
    echo "  NG: ${name}(状態コード ${code}、期待 ${want_code} / 本文: ${body})" >&2
    FAILED=$((FAILED + 1))
  fi
}

echo "smoke: ${BASE_URL}"
check "稼働確認" 200 '"status":"ok"' "${BASE_URL}/health"
check "画面の配信" 200 'いきものずかん' "${BASE_URL}/"
check "見本の画像" 200 '' -o /dev/null "${BASE_URL}/species/konara.webp"
# 画像でないものは、キーの有無にかかわらず Pl@ntNet に送りません(利用回数を使わずに確かめられます)
if [[ "$(curl -sS -m 10 "${BASE_URL}/health")" == *'"ai":true'* ]]; then
  check "画像でないファイルを断る" 415 'unsupported' -F "images=@${BASH_SOURCE[0]}" "${BASE_URL}/api/identify"
else
  check "キーがないときは、使えないと返す" 503 'not_configured' -F "images=@${BASH_SOURCE[0]}" "${BASE_URL}/api/identify"
fi

if [[ $FAILED -gt 0 ]]; then
  echo "smoke: ${FAILED} 件が失敗しました" >&2
  exit 1
fi
echo "smoke: すべて成功しました"
