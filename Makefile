# =====================================================================
# Makefile
#
# 目的:
#   起動・停止・開発作業の入口です。Docker の処理は scripts/app.sh、テストは scripts/test.sh にあり、
#   ここでは呼び出すだけです。uv の標準コマンド(uv sync など)も、そのまま直接実行できます。
# 補足: make がない環境では、`bash scripts/app.sh <コマンド>` や `uv ...` を直接使ってください。
#
# 使い方(日常の開発。Docker は不要です):
#   make sync      依存関係を導入します(uv sync --locked。uv.lock のとおりに入れます)
#   make run       アプリを起動します(画面は、先に uv run npm --prefix frontend run build でビルドします)
#   make test      テストを実行します
#   make lint      Ruff で検査します(Lint と、整形の確認。ファイルは書き換えません)
#   make fmt       Ruff で整形します(ファイルを書き換えます)
# 使い方(Docker。本番用です。コンテナは異常終了や Docker の再起動で、起動し直します):
#   make up        ビルドして起動します(healthcheck が通るまで待ちます)
#   make down      停止します(コンテナを削除します。データのボリュームは消しません)
#   make logs      ログを表示し続けます
#   make ps        サービスの状態を表示します
#   make help      この一覧を表示します
# =====================================================================
.DEFAULT_GOAL := help
.PHONY: help up down logs ps test
.PHONY: check-uv sync run lint fmt

help:
	@sed -n 's/^#   make /make /p' $(firstword $(MAKEFILE_LIST))

# uv がなければ、導入を案内して止まります(テストなどを未実施のまま成功にしないためです)
check-uv:
	@command -v uv >/dev/null 2>&1 || { echo "[エラー] uv が見つかりません。導入: https://docs.astral.sh/uv/getting-started/installation/" >&2; exit 1; }

sync: check-uv
	@uv sync --locked

run: check-uv
	@PYTHONPATH=backend/src uv run --locked --env-file .env python -m ikimonozukan

lint: check-uv
	@uv run --locked ruff check .
	@uv run --locked ruff format --check .

fmt: check-uv
	@uv run --locked ruff format .

up:
	@bash scripts/app.sh up

down:
	@bash scripts/app.sh down

logs:
	@bash scripts/app.sh logs

ps:
	@bash scripts/app.sh ps

test:
	@bash scripts/app.sh test
