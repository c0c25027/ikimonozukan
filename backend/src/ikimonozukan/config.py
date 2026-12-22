"""環境変数から設定を読み込みます。"""

import os
from collections.abc import Mapping
from dataclasses import dataclass, field
from pathlib import Path

DEFAULT_PLANTNET_URL = "https://my-api.plantnet.org"


@dataclass(frozen=True)
class Settings:
    """アプリの設定です。

    Attributes:
        api_key: Pl@ntNet の API キーです。空のときは、AI 判定を使えません。
            ログや例外に出さないよう、repr から除いています。
        plantnet_url: Pl@ntNet API の接続先です(テストで差し替えます)。
        static_dir: ビルド済みの画面を置いたディレクトリです。
        host: 待ち受けるアドレスです。
        port: 待ち受けるポートです。
    """

    api_key: str = field(default="", repr=False)
    plantnet_url: str = DEFAULT_PLANTNET_URL
    static_dir: Path = Path("frontend/dist")
    host: str = "127.0.0.1"
    port: int = 8000

    @classmethod
    def from_env(cls, env: Mapping[str, str] | None = None) -> "Settings":
        """環境変数から設定を作ります。

        Args:
            env: 読み取る環境変数です。省略すると os.environ を使います。

        Returns:
            読み取った設定です。ない項目は既定値になります。
        """
        env = os.environ if env is None else env
        return cls(
            api_key=env.get("PLANTNET_API_KEY", "").strip(),
            plantnet_url=env.get("PLANTNET_URL", DEFAULT_PLANTNET_URL).rstrip("/"),
            static_dir=Path(env.get("STATIC_DIR", "frontend/dist")),
            host=env.get("HOST", "127.0.0.1"),
            port=int(env.get("PORT", "8000")),
        )

    @property
    def ai_ready(self) -> bool:
        """AI 判定を使える設定かを返します。"""
        return bool(self.api_key)
