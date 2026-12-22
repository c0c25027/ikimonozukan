# 運用マニュアル

完全版を動かす人と、静的サイト版を配信する人向けの手引きです。

## 構成

| 版 | 動くもの | 保存するデータ |
|---|---|---|
| 完全版 | FastAPI が、画面の配信と、Pl@ntNet API への中継を行います | サーバーには何も保存しません |
| 静的サイト版 | GitHub Pages などが、ビルド済みのファイルを配信します | 同じです |

図鑑の記録は、利用者のブラウザ(IndexedDB)にだけあります。サーバーのバックアップは不要です。

## 完全版の起動と停止

```bash
cp .env.example .env                 # 初回だけ。PLANTNET_API_KEY を書きます
docker compose up --build --wait     # 起動
docker compose ps                    # 状態
docker compose logs -f               # ログ
docker compose down                  # 停止
bash scripts/test.sh --smoke         # 起動の確認(判定の回数は使いません)
```

コンテナは、異常終了や Docker の再起動のあとに、自動で起動し直します。Docker を使わない起動の方法は、[README](../README.md) にあります。

## 設定

| 変数 | 内容 | 既定 |
|---|---|---|
| `PLANTNET_API_KEY` | Pl@ntNet の API キー。空のときは AI 判定を使えません | 空 |
| `APP_PORT` | Docker で公開するポート | 8000 |
| `HOST` / `PORT` | uv で起動するときの待ち受け先 | 127.0.0.1 / 8000 |

設定を変えたら、`docker compose up --build --wait` で作り直します。

## 監視

`GET /health` が、稼働しているかと、AI 判定の設定があるか(`ai`)を返します。`ai` はキーの有無だけを示します。キーが正しいかは、実際に1回判定して確かめます。

ログの「判定に失敗しました」のあとの語で、原因が分かります。写真とキーはログに出しません。

| 語 | 原因 | 対処 |
|---|---|---|
| `auth` | キーの誤り、または許可していない IP アドレス | Pl@ntNet のアカウントの設定を確かめます |
| `quota` | 1日の上限(無料では 500 回) | 翌日(協定世界時の0時)まで待つか、契約を見直します |
| `timeout` / `network` | Pl@ntNet につながらない | サーバーの通信と、Pl@ntNet の稼働状況を確かめます |
| `upstream` | Pl@ntNet 側のエラー | 時間をおきます |

## 公開するとき

このプロトタイプには、利用者の認証と、利用回数の制限がありません。インターネットに公開すると、誰でも判定を実行でき、1日の上限を使い切られることがあります。公開する場合は、次のことを行います。

- リバースプロキシなどで、認証か、IP アドレスごとの回数の制限を付けます。
- HTTPS で配信します。HTTP では、写真が暗号化されずに送られます。
- Pl@ntNet の[利用規約](https://my.plantnet.org/terms_of_use)を確かめます。
- 写真を Pl@ntNet に送ることを、利用者に伝えます(画面にも書いてあります)。

認証を付けずに多くの人に使ってもらうときは、静的サイト版を使います。

## 静的サイト版の配信

1. リポジトリの Settings → Pages で、Source を「GitHub Actions」にします(初回だけ)。
2. `main` に push すると、`.github/workflows/pages.yml` が配信します。手で配信するときは、Actions の「GitHub Pages」で「Run workflow」を選びます。

別の場所に置くときは、`bash scripts/build_site.sh` で `_site/` を作り、その中身を置きます。相対パスで動くため、置き場所の設定はいりません。

同じ `<ユーザー名>.github.io` で配信しているほかのページからは、ブラウザの仕組み上、記録を読めます。信頼できないコードを、同じアカウントの Pages に置かないでください。

## 更新

```bash
git pull
docker compose up --build --wait
```

### Python の版を変えるとき

`pyproject.toml` の `requires-python`、`.python-version`、`backend/Dockerfile` の `FROM` をそろえ、`uv lock` を実行します。

## 秘密情報

`.env` はコミットしません。キーが漏れたときは、Pl@ntNet のアカウントでキーを作り直します。
