# いきものずかん(完全版)のコンテナイメージです。
# ビルドの起点はリポジトリのルートです(compose.yaml の build.context を参照)。
#
# 3段構成です。
#   frontend 画面をビルドします(完全版。AI の判定を使います)
#   builder  uv で依存関係を /app/.venv に導入します(uv.lock のとおりに入れます。開発用の依存は入れません)
#   runtime  .venv・ソース・uv を持ちます。起動は uv run --no-sync で行い、起動時に依存を再同期しません
#            (uv を入れるのは、版と環境の管理を、開発と同じ uv で行うためです。依存の導入は builder だけです)
# builder と runtime は同じ Python のイメージを使うため、Python の版と .venv の絶対パス(/app/.venv)が一致します。
# ホストの .venv は、.dockerignore で除外しているため、イメージに入りません。

# uv の版です。CI(.github/workflows/ci.yml の setup-uv)と同じ版に固定します。
ARG UV_VERSION=0.13.12

FROM ghcr.io/astral-sh/uv:${UV_VERSION} AS uv

FROM node:24-slim AS frontend
WORKDIR /build
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-fund --no-audit
COPY frontend/ ./
RUN npm run build

FROM python:3.15.3-slim AS builder

COPY --from=uv /uv /uvx /bin/

# UV_PYTHON_DOWNLOADS=0: イメージの Python だけを使います(uv に別の Python を取得させません)
# UV_COMPILE_BYTECODE=1: 起動を速くするため、バイトコードを作っておきます
# UV_LINK_MODE=copy: キャッシュのマウントと .venv が別のファイルシステムでも、警告なく動かします
ENV UV_PYTHON_DOWNLOADS=0 \
    UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PROJECT_ENVIRONMENT=/app/.venv

WORKDIR /app

# 依存関係の定義だけをマウントして導入します(ソースを変えても、この層のキャッシュが効きます)。
# [tool.uv] package = false のため、この1回の同期で足ります。
RUN --mount=type=cache,target=/root/.cache/uv \
    --mount=type=bind,source=uv.lock,target=uv.lock \
    --mount=type=bind,source=pyproject.toml,target=pyproject.toml \
    --mount=type=bind,source=.python-version,target=.python-version \
    uv sync --locked --no-dev

FROM python:3.15.3-slim AS runtime

# UV_PYTHON_DOWNLOADS=0: 実行時も、イメージの Python だけを使います
# UV_PROJECT_ENVIRONMENT: builder が作った .venv を使います
# UV_CACHE_DIR: 実行ユーザー(app)が書き込める場所にします
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    UV_PYTHON_DOWNLOADS=0 \
    UV_PROJECT_ENVIRONMENT=/app/.venv \
    UV_CACHE_DIR=/tmp/uv-cache \
    PATH=/app/.venv/bin:$PATH \
    PYTHONPATH=/app/backend/src \
    HOST=0.0.0.0 \
    PORT=8000 \
    STATIC_DIR=/app/frontend/dist

WORKDIR /app

# root では動かしません。写真も記録もサーバーには保存しないため、書き込む場所は用意しません。
RUN useradd --create-home --uid 10001 app

COPY --from=uv /uv /uvx /bin/
COPY --from=builder /app/.venv /app/.venv
# uv run がプロジェクトを見つけるための定義です(--no-sync のため、依存は再同期されません)
COPY pyproject.toml uv.lock .python-version ./
COPY backend/src ./backend/src
COPY --from=frontend /build/dist ./frontend/dist

USER app
EXPOSE 8000

HEALTHCHECK --interval=5s --timeout=3s --start-period=2s --retries=10 \
    CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health', timeout=2)"]

CMD ["uv", "run", "--no-sync", "python", "-m", "ikimonozukan"]
