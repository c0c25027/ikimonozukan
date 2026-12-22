#!/usr/bin/env bash
# =====================================================================
# test.sh
#
# 目的:
#   リポジトリ内の全テストを実行する入口です。CI(.github/workflows/ci.yml)からも実行されます。
#
# 使い方:
#   bash scripts/test.sh           単体テストとスクリプトのテストを実行します
#   bash scripts/test.sh --smoke   起動中のアプリに対して tests/integration/smoke.sh を実行します
#
# 実行するテスト(自動で検出します):
#   2. backend/tests/test_*.py         Python のテスト
#        uv.lock がある(uv で管理している)とき: uv run --locked pytest(uv が必須です。ないときは導入を案内して失敗します)
#        uv.lock がない(従来の)とき: python3 -m unittest(PYTHONPATH=backend/src)
#   3. frontend/tests/*.test.js       画面の部品のテスト(node --test。依存がなければ npm ci で導入します)
#   4. tests/skill/test_*.sh           スキルの SKILL.md の形式の検査(init.sh --type skill のとき)
#   他の言語のテストを足すときは、run_project_tests に追記してください。
#
# テストが0件のとき:
#   成功とは見なさず、終了コード1で止まります(テストがないのに緑になるのを防ぐためです)。
#   意図して無効にする場合だけ、tests/.tests-disabled に理由を1行以上書いてください。
#   理由を表示して終了コード0で終わります。
#
# 環境変数:
#   PT_TEST_ROOT  テストを探す起点(既定はリポジトリのルート。このスクリプト自身のテスト用です)
#
# 戻り値:
#   0: 全テスト成功(または理由つきで無効)/ 1: 失敗、またはテストが0件 / 2: 使い方の誤り
# =====================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source-path=SCRIPTDIR
source "$SCRIPT_DIR/lib/common.sh"

# 実行したテスト群の数と、失敗した数です(関数をまたいで数えるため、グローバルに置きます)
SUITES_RUN=0
SUITES_FAILED=0

# ---------------------------------------------------------------------
# run_suite: テスト群を1つ実行し、結果を数えます。
#   引数: $1 表示名 / $2以降 実行するコマンド
#   動作: 失敗しても止めず、最後にまとめて判定します
# ---------------------------------------------------------------------
run_suite() {
  local name="$1"
  shift
  pt_info "== ${name}"
  SUITES_RUN=$((SUITES_RUN + 1))
  if ! "$@"; then
    pt_error "失敗: ${name}"
    SUITES_FAILED=$((SUITES_FAILED + 1))
  fi
}


# ---------------------------------------------------------------------
# run_uv_pytest: uv.lock のとおりの環境で、pytest を実行します。
#   引数: $1 プロジェクトのルート
#   動作: --locked を付けるため、uv.lock が pyproject.toml と合っていないときは失敗します
#   戻り値: pytest の終了コード
# ---------------------------------------------------------------------
run_uv_pytest() {
  (cd "$1" && uv run --locked pytest -q)
}

# ---------------------------------------------------------------------
# run_python_tests: backend/tests/test_*.py があれば、Python のテストを実行します。
#   引数: $1 テストを探す起点
#   動作:
#     - uv.lock がある(uv で管理している)とき: pytest を uv 経由で実行します。
#       uv がなければ、導入を案内して失敗します(テストを実行しないまま成功にしないため、
#       unittest に切り替えることもしません)。
#     - uv.lock がない(従来の)とき: python3 -m unittest で実行します。python3 がなければ失敗です。
# ---------------------------------------------------------------------
run_python_tests() {
  local root="$1"
  compgen -G "$root/backend/tests/test_*.py" >/dev/null || return 0
  if [[ -f "$root/uv.lock" ]]; then
    if ! pt_has uv; then
      run_suite "python(uv): backend/tests" pt_die 1 \
        "このプロジェクトは uv で依存関係を管理しています(uv.lock があります)が、uv が見つかりません。" \
        "uv を導入してから、もう一度実行してください: https://docs.astral.sh/uv/getting-started/installation/"
      return 0
    fi
    run_suite "python(uv): backend/tests" run_uv_pytest "$root"
    return 0
  fi
  if ! pt_has python3; then
    run_suite "python: backend/tests" pt_die 1 "python3 が見つからないため、Python のテストを実行できません。"
    return 0
  fi
  run_suite "python: backend/tests" env PYTHONPATH="$root/backend/src" \
    python3 -m unittest discover -s "$root/backend/tests" -p 'test_*.py'
}

# ---------------------------------------------------------------------
# run_frontend_checks: 依存を導入し、画面のテストと、2つの版のビルドを行います。
#   引数: $1 プロジェクトのルート
#   動作: 静的サイト版に API を呼ぶコードがなく、ファイルを直接開いても動く形であることも確かめます
# ---------------------------------------------------------------------
run_frontend_checks() (
  cd "$1/frontend" || return 1
  if [[ ! -d node_modules ]]; then
    pt_npm ci --no-fund --no-audit || return 1
  fi
  pt_npm test && pt_npm run build && pt_npm run build:pages || return 1
  if grep -q 'type="module"' dist-pages/index.html; then
    pt_error "静的サイト版が、ファイルを直接開いたときに動かない形です。"
    return 1
  fi
  if grep -rq '/api/identify' dist-pages; then
    pt_error "静的サイト版に、API を呼ぶコードが入っています。"
    return 1
  fi
)

# ---------------------------------------------------------------------
# run_frontend_tests: frontend/tests/*.test.js があれば、画面のテストを実行します。
#   引数: $1 テストを探す起点
# ---------------------------------------------------------------------
run_frontend_tests() {
  compgen -G "$1/frontend/tests/*.test.js" >/dev/null || return 0
  if ! pt_has_npm; then
    run_suite "node: frontend" pt_die 1 "uv が見つかりません。導入: https://docs.astral.sh/uv/getting-started/installation/(Node.js の npm でも代用できます)"
    return 0
  fi
  run_suite "node: frontend" run_frontend_checks "$1"
}

# ---------------------------------------------------------------------
# run_skill_tests: tests/skill/test_*.sh があれば、1ファイルずつ実行します。
#   引数: $1 テストを探す起点
#   動作: スキルのプロダクト(init.sh --type skill)の、SKILL.md の形式の検査を実行します
# ---------------------------------------------------------------------
run_skill_tests() {
  local root="$1" f
  for f in "$root"/tests/skill/test_*.sh; do
    [[ -f "$f" ]] || continue
    run_suite "skill: ${f#"$root"/}" bash "$f"
  done
}

# ---------------------------------------------------------------------
# run_project_tests: プロジェクト固有のテストを実行します。
#   引数: $1 テストを探す起点
#   動作: 他の言語・フレームワークのテストを足す場合は、ここに run_suite を追記します
# ---------------------------------------------------------------------
run_project_tests() {
  run_python_tests "$1"
  run_frontend_tests "$1"
  run_skill_tests "$1"
}

# ---------------------------------------------------------------------
# main: テストを実行し、件数と結果を判定します。
#   引数: [--smoke]
# ---------------------------------------------------------------------
main() {
  local root
  root="${PT_TEST_ROOT:-$(pt_root)}"

  case "${1:-}" in
    "") ;;
    --smoke)
      [[ -f "$root/tests/integration/smoke.sh" ]] ||
        pt_die 1 "tests/integration/smoke.sh がありません。"
      exec bash "$root/tests/integration/smoke.sh"
      ;;
    *)
      echo "usage: bash scripts/test.sh [--smoke]" >&2
      exit 2
      ;;
  esac

  local disabled="$root/tests/.tests-disabled"
  if [[ -f "$disabled" ]]; then
    if [[ -z "$(tr -d '[:space:]' <"$disabled")" ]]; then
      pt_die 1 "tests/.tests-disabled が空です。テストを無効にする理由を書いてください。"
    fi
    pt_warn "テストは無効になっています。理由: $(head -n 1 "$disabled")"
    exit 0
  fi

  run_project_tests "$root"

  if [[ $SUITES_RUN -eq 0 ]]; then
    pt_error "テストが1件もありません。テストを追加してください。"
    pt_error "意図して無効にする場合だけ、tests/.tests-disabled に理由を書きます。"
    exit 1
  fi
  if [[ $SUITES_FAILED -gt 0 ]]; then
    pt_die 1 "${SUITES_RUN} 群のうち ${SUITES_FAILED} 群が失敗しました。"
  fi
  pt_info "OK: ${SUITES_RUN} 群のテストがすべて成功しました。"
}

main "$@"
