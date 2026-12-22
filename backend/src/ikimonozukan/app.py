"""Web アプリの組み立てです。"""

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI, File, UploadFile
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from ikimonozukan.config import Settings
from ikimonozukan.plantnet import PlantNetClient, PlantNetError

logger = logging.getLogger("ikimonozukan")

MAX_IMAGE_BYTES = 10 * 1024 * 1024
# 画面で選べる枚数と同じです。Pl@ntNet は、1回に5枚まで受け付けます
MAX_IMAGES = 4
# 拡張子や申告された種類は信用せず、先頭のバイトで画像の種類を決めます
IMAGE_SIGNATURES = {b"\xff\xd8\xff": "image/jpeg", b"\x89PNG\r\n\x1a\n": "image/png"}


def detect_image_type(data: bytes) -> str | None:
    """先頭のバイトから、画像の種類を調べます。

    Args:
        data: ファイルの中身です。

    Returns:
        image/jpeg か image/png です。どちらでもないときは None です。
    """
    for signature, content_type in IMAGE_SIGNATURES.items():
        if data.startswith(signature):
            return content_type
    return None


def error_response(code: str, status: int, *, retriable: bool = False) -> JSONResponse:
    """失敗の応答を作ります。文言は画面側で決めるため、識別子だけを返します。"""
    return JSONResponse({"error": code, "retriable": retriable}, status_code=status)


def create_app(settings: Settings, transport: httpx.AsyncBaseTransport | None = None) -> FastAPI:
    """アプリを作ります。

    Args:
        settings: アプリの設定です。
        transport: Pl@ntNet への通信の実装です(テストで差し替えます)。

    Returns:
        API と、ビルド済みの画面を配信するアプリです。
    """
    # httpx は、接続先の URL を INFO で記録します。URL に API キーが入るため、記録させません
    logging.getLogger("httpx").setLevel(logging.WARNING)
    client = PlantNetClient(settings.api_key, settings.plantnet_url, transport)

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        logger.info("AI 判定: %s", "使えます" if settings.ai_ready else "使えません(キーが未設定)")
        yield
        await client.close()

    app = FastAPI(title="ikimonozukan", lifespan=lifespan)

    @app.get("/health")
    async def health() -> dict:
        """稼働しているかと、AI 判定を使えるかを返します。"""
        return {"status": "ok", "ai": settings.ai_ready}

    @app.post("/api/identify")
    async def identify(images: list[UploadFile] = File()) -> JSONResponse:  # noqa: B008
        """同じ植物の写真(1〜4枚)を受け取り、植物の候補を返します。写真は保存しません。"""
        if not settings.ai_ready:
            return error_response("not_configured", 503)
        if len(images) > MAX_IMAGES:
            return error_response("too_many", 413)
        photos = []
        for image in images:
            data = await image.read(MAX_IMAGE_BYTES + 1)
            if len(data) > MAX_IMAGE_BYTES:
                return error_response("too_large", 413)
            content_type = detect_image_type(data)
            if content_type is None:
                return error_response("unsupported", 415)
            photos.append((data, content_type))
        try:
            candidates = await client.identify(photos)
        except PlantNetError as error:
            logger.warning("判定に失敗しました: %s", error.code)
            return error_response(error.code, error.status, retriable=error.retriable)
        return JSONResponse({"candidates": [c.to_json() for c in candidates]})

    if settings.static_dir.is_dir():
        app.mount("/", StaticFiles(directory=settings.static_dir, html=True), name="static")
    else:
        logger.warning("画面がビルドされていません: %s", settings.static_dir)
    return app
