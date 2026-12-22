#!/usr/bin/env bash
# =====================================================================
# setup.sh
#
# 目的:
#   cloneした直後に1回実行する初回セットアップです。PC を変えたときも実行します。
#
# 動作:
#   1. ツール(git は必須。uv は Python の開発用。docker / docker compose は、Docker で動かすときだけ)の有無を確認します
#   2. .env がなければ .env.example から作成します
#   3. Gitフック(.githooks/)を有効にします(git config core.hooksPath)。
#      既に別の値が設定されている場合は、上書きしません
#   4. gitleaks の有無と、コミット用メールアドレスの設定を確認します(アドレスは表示しません)
#   5. プロジェクト固有のセットアップを行います(uv.lock があり、uv が使えるときは uv sync --locked で依存を導入します)
#
# 戻り値:
#   0: 完了(警告があっても続行します)/ 1: git がない、またはリポジトリ外で実行した
# =====================================================================
set -euo pipefail

# ---------------------------------------------------------------------
# warn: 警告メッセージを標準エラーに出します。
#   引数: $* メッセージ
# ---------------------------------------------------------------------
warn() { echo "  [警告] $*" >&2; }

# ---------------------------------------------------------------------
# ok: 成功メッセージを出します。
#   引数: $* メッセージ
# ---------------------------------------------------------------------
ok() { echo "  [OK] $*"; }

# ---------------------------------------------------------------------
# check_tools: 必要なツールの有無を確認します。git がなければ終了します。
# ---------------------------------------------------------------------
check_tools() {
  echo "1. ツールの確認"
  if ! command -v git >/dev/null 2>&1; then
    echo "  [エラー] git が見つかりません。インストールしてから再実行してください。" >&2
    exit 1
  fi
  ok "git"
  # uv: Python の開発(依存の導入・実行・テスト)に使います。Docker がなくても、これだけで開発できます。
  if command -v uv >/dev/null 2>&1; then
    ok "uv"
  elif [[ -f uv.lock ]]; then
    warn "uv が見つかりません。このプロジェクトは uv で依存関係を管理しています(uv.lock があります)。"
    warn "  導入: https://docs.astral.sh/uv/getting-started/installation/"
  fi
  # docker: 必須ではありません。Docker でアプリを動かすとき(make up)だけ必要です。
  if command -v docker >/dev/null 2>&1; then
    ok "docker"
    if docker compose version >/dev/null 2>&1; then
      ok "docker compose"
    else
      warn "docker compose(v2)が使えません。Docker で動かす場合は、Docker Desktop または compose プラグインを導入してください。"
    fi
  else
    ok "docker はありません(Docker で動かさない開発には不要です。make up を使うときだけ導入してください)"
  fi
}

# ---------------------------------------------------------------------
# create_env: .env がなければ .env.example から作成します。既存の .env は上書きしません。
# ---------------------------------------------------------------------
create_env() {
  echo "2. .env の作成"
  if [[ -f .env ]]; then
    ok ".env は既にあります(上書きしません)"
  elif [[ -f .env.example ]]; then
    cp .env.example .env
    ok ".env を作成しました。必要な値を記入してください。"
  else
    warn ".env.example がありません。"
  fi
}

# ---------------------------------------------------------------------
# enable_hooks: .githooks/ をこのリポジトリのGitフックとして有効にします。
#   core.hooksPath はclone(PC)ごとの設定のため、PCを変えたら再実行が必要です。
# ---------------------------------------------------------------------
enable_hooks() {
  echo "3. Gitフックの有効化"
  if [[ ! -d .githooks ]]; then
    ok ".githooks/ はありません(公開版のため、Git フックは使いません)"
    return 0
  fi
  local current
  current="$(git config --local core.hooksPath || true)"
  if [[ -n "$current" && "$current" != ".githooks" ]]; then
    # 他の仕組み(husky など)が設定している場合は、上書きしません
    warn "core.hooksPath は既に「${current}」に設定されています。上書きしません。"
    warn "  .githooks/pre-commit を使う場合は、その仕組みから呼び出してください。"
    return 0
  fi
  git config core.hooksPath .githooks
  chmod +x .githooks/* 2>/dev/null || true
  ok "core.hooksPath = .githooks"
}

# ---------------------------------------------------------------------
# check_safety: gitleaks の有無と、コミット用メールアドレスを確認します。
# ---------------------------------------------------------------------
check_safety() {
  echo "4. 誤コミット対策の確認"
  if command -v gitleaks >/dev/null 2>&1; then
    ok "gitleaks"
  else
    warn "gitleaks が見つかりません。コミット前の秘密情報検査が行われません。"
    warn "  macOS: brew install gitleaks / その他: https://github.com/gitleaks/gitleaks/releases"
  fi

  local email
  email=$(git config user.email || true)
  if [[ -z "$email" ]]; then
    warn "git の user.email が未設定です。"
  elif [[ "$email" != *"users.noreply.github.com" ]]; then
    # アドレスそのものは表示しません(端末の記録や画面共有に残さないためです)
    warn "user.email が GitHub の noreply アドレスではありません(git config user.email で確認できます)。"
    warn "  公開リポジトリでは、コミットにこのアドレスが残ります。意図したものか確認してください。"
  else
    ok "user.email は noreply アドレスです"
  fi
}

# ---------------------------------------------------------------------
# setup_project: プロジェクト固有のセットアップです。
# ---------------------------------------------------------------------
setup_project() {
  echo "5. プロジェクト固有のセットアップ"
  if [[ -f uv.lock ]]; then
    if command -v uv >/dev/null 2>&1; then
      # --locked: uv.lock が pyproject.toml と合っていなければ、失敗します(勝手に更新しません)
      uv sync --locked
      ok "依存関係を導入しました(uv sync --locked)"
    else
      warn "uv がないため、依存関係を導入していません。uv を導入してから、もう一度実行してください。"
    fi
  else
    # 依存の導入やイメージのビルドが必要になったら、ここに足します(例: docker compose build)
    ok "追加の準備はありません"
  fi
}

main() {
  cd "$(dirname "${BASH_SOURCE[0]}")/.."
  git rev-parse --is-inside-work-tree >/dev/null 2>&1 || {
    echo "[エラー] Gitリポジトリの中で実行してください(Gitフックを設定するためです)。" >&2
    exit 1
  }
  check_tools
  create_env
  enable_hooks
  check_safety
  setup_project
  echo "セットアップが終わりました。"
}

main "$@"
