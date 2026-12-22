"""Pl@ntNet API のクライアントです。

仕様: https://my.plantnet.org/doc/api/identify
"""

from dataclasses import asdict, dataclass

import httpx

TIMEOUT_SECONDS = 30.0
MAX_RESULTS = 5


@dataclass(frozen=True)
class Candidate:
    """判定の候補1件です。

    Attributes:
        scientific_name: 学名(命名者を除いたもの)です。
        common_name: 日本語の名前です。ないときは空文字です。
        score: 確からしさです(0〜1)。
    """

    scientific_name: str
    common_name: str
    score: float

    def to_json(self) -> dict:
        """画面に返す形(キャメルケースの辞書)にします。"""
        data = asdict(self)
        return {
            "scientificName": data["scientific_name"],
            "commonName": data["common_name"],
            "score": data["score"],
        }


class PlantNetError(Exception):
    """判定に失敗したことを表します。

    API の応答の本文は持ちません(キーや接続元の情報が、画面やログに出るのを防ぐためです)。

    Attributes:
        code: 画面が文言を選ぶための識別子です。
        status: 画面に返す HTTP の状態コードです。
        retriable: 時間をおけば成功する見込みがあるかです。
    """

    def __init__(self, code: str, status: int, *, retriable: bool) -> None:
        super().__init__(code)
        self.code = code
        self.status = status
        self.retriable = retriable


class PlantNetClient:
    """写真を Pl@ntNet に送り、植物の候補を受け取ります。"""

    def __init__(
        self, api_key: str, base_url: str, transport: httpx.AsyncBaseTransport | None = None
    ) -> None:
        """クライアントを作ります。

        Args:
            api_key: Pl@ntNet の API キーです。
            base_url: 接続先です。
            transport: 通信の実装です(テストで差し替えます)。
        """
        self._api_key = api_key
        self._http = httpx.AsyncClient(
            base_url=base_url, timeout=TIMEOUT_SECONDS, transport=transport
        )

    async def close(self) -> None:
        """接続を閉じます。"""
        await self._http.aclose()

    async def identify(self, photos: list[tuple[bytes, str]]) -> list[Candidate]:
        """同じ植物を写した写真を、まとめて判定します。

        Args:
            photos: 写真の中身と形式(image/jpeg または image/png)の組です。5枚まで送れます。

        Returns:
            確からしい順の候補です。植物と認識されなかったときは、空のリストです。

        Raises:
            PlantNetError: 通信の失敗、利用回数の上限、キーの誤りなどです。
        """
        try:
            response = await self._http.post(
                "/v2/identify/all",
                params={"api-key": self._api_key, "lang": "ja", "nb-results": MAX_RESULTS},
                files=[("images", ("photo", data, kind)) for data, kind in photos],
                data={"organs": ["auto"] * len(photos)},
            )
        except httpx.TimeoutException:
            raise PlantNetError("timeout", 504, retriable=True) from None
        except httpx.HTTPError:
            raise PlantNetError("network", 503, retriable=True) from None

        if response.status_code == 404:
            return []
        if response.status_code == 429:
            raise PlantNetError("quota", 429, retriable=False)
        if response.status_code in (401, 403):
            raise PlantNetError("auth", 502, retriable=False)
        if response.status_code != 200:
            raise PlantNetError("upstream", 503, retriable=True)
        try:
            return [self._to_candidate(item) for item in response.json()["results"][:MAX_RESULTS]]
        except ValueError, KeyError, TypeError:
            raise PlantNetError("upstream", 503, retriable=True) from None

    @staticmethod
    def _to_candidate(item: dict) -> Candidate:
        """応答の1件を、候補に変換します。"""
        species = item["species"]
        names = species.get("commonNames") or [""]
        return Candidate(
            scientific_name=species["scientificNameWithoutAuthor"],
            common_name=names[0],
            score=round(float(item["score"]), 4),
        )
