"""起動の入口です(python -m ikimonozukan)。"""

import logging

import uvicorn

from ikimonozukan.app import create_app
from ikimonozukan.config import Settings


def main() -> None:
    """設定を読み込み、サーバーを起動します。Ctrl+C で止まります。"""
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    settings = Settings.from_env()
    uvicorn.run(create_app(settings), host=settings.host, port=settings.port)


if __name__ == "__main__":
    main()
