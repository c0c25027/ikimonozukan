"""API のテストです。Pl@ntNet への通信は差し替え、外部には接続しません。"""

import logging
from pathlib import Path

import httpx
import pytest
from fastapi.testclient import TestClient

from ikimonozukan.app import MAX_IMAGE_BYTES, MAX_IMAGES, create_app
from ikimonozukan.config import Settings

JPEG = b"\xff\xd8\xff\xe0" + b"0" * 32
PNG = b"\x89PNG\r\n\x1a\n" + b"0" * 32
KEY = "test-key-for-unit-tests"
# 公式の仕様(https://my.plantnet.org/doc/api/identify)の項目名に合わせた応答です
RESULT = {
    "results": [
        {
            "score": 0.81234,
            "species": {
                "scientificNameWithoutAuthor": "Quercus acutissima",
                "commonNames": ["クヌギ"],
            },
        },
        {
            "score": 0.1,
            "species": {"scientificNameWithoutAuthor": "Quercus variabilis", "commonNames": []},
        },
    ],
    "remainingIdentificationRequests": 499,
}


class FakePlantNet:
    """Pl@ntNet の代わりに応答し、受け取った要求を記録します。"""

    def __init__(self, status: int = 200, body: object = None, error: Exception | None = None):
        self.status = status
        self.body = RESULT if body is None else body
        self.error = error
        self.requests: list[httpx.Request] = []

    async def __call__(self, request: httpx.Request) -> httpx.Response:
        await request.aread()
        self.requests.append(request)
        if self.error:
            raise self.error
        return httpx.Response(self.status, json=self.body)


def make_client(fake: FakePlantNet, key: str = KEY, static: Path = Path("no-such-dir")):
    """差し替えた通信を使う、テスト用のクライアントを作ります。"""
    settings = Settings(api_key=key, static_dir=static)
    return TestClient(create_app(settings, httpx.MockTransport(fake)))


def post(client: TestClient, *photos: bytes):
    """写真を送ります。省略したときは、1枚だけ送ります。"""
    files = [("images", ("a.jpg", data, "image/jpeg")) for data in photos or (JPEG,)]
    return client.post("/api/identify", files=files)


def test_identify_returns_candidates_and_follows_api_spec():
    fake = FakePlantNet()
    response = post(make_client(fake))
    assert response.status_code == 200
    assert response.json() == {
        "candidates": [
            {"scientificName": "Quercus acutissima", "commonName": "クヌギ", "score": 0.8123},
            {"scientificName": "Quercus variabilis", "commonName": "", "score": 0.1},
        ]
    }
    request = fake.requests[0]
    assert request.url.path == "/v2/identify/all"
    assert request.url.params["api-key"] == KEY
    assert request.url.params["lang"] == "ja"
    body = request.content
    assert b'name="images"' in body and b'name="organs"' in body and JPEG in body


def test_photos_are_sent_together_with_matching_organs():
    fake = FakePlantNet()
    assert post(make_client(fake), JPEG, PNG).status_code == 200
    body = fake.requests[0].content
    assert len(fake.requests) == 1
    assert body.count(b'name="images"') == body.count(b'name="organs"') == 2
    assert b"image/jpeg" in body and b"image/png" in body


def test_too_many_photos_are_not_sent():
    fake = FakePlantNet()
    response = post(make_client(fake), *[JPEG] * (MAX_IMAGES + 1))
    assert (response.status_code, response.json()["error"]) == (413, "too_many")
    assert fake.requests == []


def test_not_a_plant_returns_empty_candidates():
    response = post(make_client(FakePlantNet(status=404, body={"message": "Species not found"})))
    assert (response.status_code, response.json()) == (200, {"candidates": []})


@pytest.mark.parametrize(
    ("upstream", "status", "code", "retriable"),
    [
        (429, 429, "quota", False),
        (401, 502, "auth", False),
        (403, 502, "auth", False),
        (500, 503, "upstream", True),
    ],
)
def test_upstream_errors_do_not_expose_details(upstream, status, code, retriable):
    fake = FakePlantNet(status=upstream, body={"message": "secret detail 203.0.113.9"})
    response = post(make_client(fake))
    assert response.status_code == status
    assert response.json() == {"error": code, "retriable": retriable}


@pytest.mark.parametrize(
    ("error", "status", "code"),
    [(httpx.ReadTimeout("x"), 504, "timeout"), (httpx.ConnectError("x"), 503, "network")],
)
def test_network_errors(error, status, code):
    response = post(make_client(FakePlantNet(error=error)))
    assert (response.status_code, response.json()["error"]) == (status, code)


def test_broken_response_is_treated_as_upstream_error():
    response = post(make_client(FakePlantNet(body={"unexpected": True})))
    assert (response.status_code, response.json()["error"]) == (503, "upstream")


@pytest.mark.parametrize(
    ("data", "status", "code"),
    [
        (b"GIF89a....", 415, "unsupported"),
        (b"", 415, "unsupported"),
        (b"\xff\xd8\xff" + b"0" * MAX_IMAGE_BYTES, 413, "too_large"),
    ],
)
def test_invalid_images_are_not_sent(data, status, code):
    fake = FakePlantNet()
    response = post(make_client(fake), data)
    assert (response.status_code, response.json()["error"]) == (status, code)
    assert fake.requests == []


def test_without_key_ai_is_reported_as_unavailable():
    fake = FakePlantNet()
    client = make_client(fake, key="")
    assert client.get("/health").json() == {"status": "ok", "ai": False}
    response = post(client)
    assert (response.status_code, response.json()["error"]) == (503, "not_configured")
    assert fake.requests == []


def test_api_key_is_not_logged(caplog):
    caplog.set_level(logging.DEBUG)
    post(make_client(FakePlantNet()))
    post(make_client(FakePlantNet(status=500)))
    assert KEY not in caplog.text
    assert KEY not in repr(Settings(api_key=KEY))


def test_static_files_are_served(tmp_path):
    (tmp_path / "index.html").write_text("<title>いきものずかん</title>", encoding="utf-8")
    response = make_client(FakePlantNet(), static=tmp_path).get("/")
    assert response.status_code == 200
    assert "いきものずかん" in response.text


def test_settings_from_env():
    settings = Settings.from_env({"PLANTNET_API_KEY": " k ", "PORT": "9000", "HOST": "0.0.0.0"})
    assert (settings.api_key, settings.port, settings.host) == ("k", 9000, "0.0.0.0")
    assert not Settings.from_env({}).ai_ready
