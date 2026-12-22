# いきものずかん

<!-- badges:start -->
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![uv](https://img.shields.io/badge/uv-DE5FE9?logo=uv&logoColor=white)
![React](https://img.shields.io/badge/React-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
<!-- badges:end -->

森で見つけた植物の写真に、証拠の丸をつけて、正体をつきとめる図鑑アプリです。「これ、なに？」で終わる会話を、いっしょに調べる遊びに変えるために作ったプロトタイプです。

**[紹介ページ](https://c0c25027.github.io/ikimonozukan/)** ／ **[アプリを試す(体験版)](https://c0c25027.github.io/ikimonozukan/app/)**

## 概要

| 項目 | 内容 |
|---|---|
| 名前 | いきものずかん(ikimonozukan) |
| 目的 | 自然に特別な関心がない親子が、見つけた植物に興味を持ち、記録を残せるようにします |
| 対象ユーザー | 小学校5・6年生(ひとりでも、保護者や友だちと一緒でも) |
| 主な機能 | 地図で影を選ぶ → 写真に証拠の丸をつける → 正体を自分で決める → 図鑑とランクを育てる → 観察シートを印刷する |
| 使用技術 | React・Vite、Python・FastAPI、Pl@ntNet API |
| 開発状況 | 開発中(プロトタイプ) |
| 管理者 | c0c25027 |

> **できないこと・前提・注意**: 想定した利用者に使ってもらう検証は、まだ行っていません。名前が正しいことは保証しません。食べられるか、毒があるかの判断には使わないでください。地図の森は架空です。

## 2つの版

画面と図鑑のしくみは共通で、AI の参考判定の部分だけが違います。

| | 完全版 | 静的サイト版(体験版) |
|---|---|---|
| AI の参考判定 | Pl@ntNet の AI が、写真から上位3つの候補を出します。聞かずに進むこともできます | 実際の AI は動きません。サンプル写真でだけ、用意した例を「体験用の例」と示して見せます |
| 動かす場所 | 自分の PC やサーバー(uv または Docker) | GitHub Pages などの静的な配信 |
| API キー | 必要です(無料) | いりません |
| 写真の送り先 | AI に聞くときだけ、Pl@ntNet に送ります(送る前に画面で伝えます) | どこにも送りません |

どちらの版も、図鑑の記録は、使っているブラウザの中にだけ保存します。

## 画面イメージ

![影を選ぶ画面、写真に丸をつける画面、正体があらわれる画面、図鑑の画面](docs/images/app.webp)

左から、影を選ぶ、写真に証拠の丸をつける、正体があらわれる、図鑑が育つ、の4つの画面です。

## 使い始める

### 前提条件

| ツール | 必要な版 | 確認コマンド | 使うとき |
|---|---|---|---|
| Git | 2 以上 | `git --version` | どちらの版でも |
| [uv](https://docs.astral.sh/uv/getting-started/installation/) | 0.13 以上 | `uv --version` | 日常の開発(完全版・静的サイト版)。Python と Node.js も uv が導入します |
| Docker(Compose v2) | 2 以上 | `docker compose version` | 完全版の本番 |

<details>
<summary>uv と Docker の導入(入っていない場合)</summary>

入っているかは、`uv --version` と `docker compose version` で確かめます。導入したあとは、ターミナルを開き直します。

#### uv

```bash
# macOS・Linux
curl -LsSf https://astral.sh/uv/install.sh | sh
```

```powershell
# Windows(PowerShell)
powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
```

パッケージ管理ツールでも導入できます(Windows は `winget install --id=astral-sh.uv -e`、macOS は `brew install uv`)。

#### Docker

Windows と macOS は、Docker Desktop を導入します(Compose v2 が含まれます)。導入の方法は、公式の手順([Windows](https://docs.docker.com/desktop/setup/install/windows-install/)・[macOS](https://docs.docker.com/desktop/setup/install/mac-install/))にあります。Windows では、winget でも導入できます。従業員が 250 人を超える、または年間の売上高が 1,000 万ドルを超える組織で使う場合は、有料の契約が要ります。

```powershell
# Windows(PowerShell)
winget install -e --id Docker.DockerDesktop
```

Ubuntu は、Docker の公式の apt リポジトリから Docker Engine を導入します([公式の手順](https://docs.docker.com/engine/install/ubuntu/))。

```bash
# Ubuntu: Docker の apt リポジトリを登録します
sudo apt update
sudo apt install ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
sudo tee /etc/apt/sources.list.d/docker.sources <<EOF
Types: deb
URIs: https://download.docker.com/linux/ubuntu
Suites: $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}")
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
EOF
sudo apt update

# Docker Engine と Compose v2 を導入し、動作を確かめます
sudo apt install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo docker run hello-world
```

`sudo` なしで使う場合は、`sudo usermod -aG docker $USER` を実行し、ログインし直します。`docker` グループには root と同じ強い権限があるため、自分だけが使う PC で行います。

</details>

### API キーの準備(完全版)

1. [Pl@ntNet API](https://my.plantnet.org/) でアカウントを作り、API キーを発行します。無料で使えるのは、1日 500 回までです。
2. `.env.example` を `.env` に複製し、`PLANTNET_API_KEY=` の右にキーを書きます。`.env` はコミットされません。

キーが空のままでも起動します。その場合は、AI に聞かずに、自分で見くらべて決められます。

### 完全版: 日常の開発(uv)

必要なのは uv だけです。Python と、画面のビルドに使う Node.js は、`uv sync` が `.venv` の中に導入します(Node.js の分は約60MBです)。PC に導入済みの Python や Node.js には影響しません。Docker も不要です。

アプリは手前(ターミナル)で動きます。止めるときは **Ctrl+C** を押します。

```bash
# macOS・Linux・Git Bash
git clone https://github.com/c0c25027/ikimonozukan.git
cd ikimonozukan
cp .env.example .env                                      # 初回だけ。PLANTNET_API_KEY を書きます
uv sync --locked                                          # 依存を導入します
uv run --locked npm --prefix frontend ci                  # 画面の依存を導入します
uv run --locked npm --prefix frontend run build           # 画面をビルドします
PYTHONPATH=backend/src uv run --locked --env-file .env python -m ikimonozukan
```

```powershell
# Windows(PowerShell)。clone のあとに実行します
Copy-Item .env.example .env
uv sync --locked
uv run --locked npm --prefix frontend ci
uv run --locked npm --prefix frontend run build
$env:PYTHONPATH = "backend/src"
uv run --locked --env-file .env python -m ikimonozukan
```

`http://localhost:8000` を開きます。画面を直しながら確かめるときは、別のターミナルで `uv run --locked npm --prefix frontend run dev` を実行し、`http://localhost:5173` を開きます。

### 完全版: 本番(Docker)

```bash
cp .env.example .env                 # 初回だけ。Windows(PowerShell)では Copy-Item .env.example .env
docker compose up --build --wait     # ビルドして、裏で起動します
docker compose logs -f               # ログを見ます(Ctrl+C で抜けます)
docker compose down                  # 停止します
```

異常終了や Docker の再起動のあとは、自動で起動し直します。利用者を限らずに公開する前に、[運用マニュアル](docs/operations-manual.md)の「公開するとき」を読んでください。

### 静的サイト版

```bash
bash scripts/build_site.sh        # _site/ に、紹介ページとアプリを作ります
```

できた `_site/index.html` を、ブラウザで開きます(ダブルクリックで開けます)。`pages/index.html` は組み立てる前のファイルなので、直接開いてもアプリは動きません。

`main` に push すると、`.github/workflows/pages.yml` が GitHub Pages に配信します。

### テスト

```bash
bash scripts/test.sh              # バックエンドと画面のテスト、2つの版のビルド
bash scripts/test.sh --smoke      # 起動中の完全版を確かめます
```

## 使い方

地図で場所と影を選び、写真を撮ります。手元に写真がなければ、サンプルで試せます。お手本とくらべて、写真の中の特徴に丸をつけ、正体を自分で決めると、図鑑に残ります。詳しくは[ユーザーマニュアル](docs/user-manual.md)にあります。

## 困ったとき

| 症状 | 対処 |
|---|---|
| 「PLANTNET_API_KEY が未設定です」 | `.env` にキーを書き、起動し直します |
| 「API キーと、許可した IP アドレスを確かめてください」 | キーの書き間違いか、Pl@ntNet の設定で IP アドレスを制限しています。Pl@ntNet のアカウントの設定を確かめます |
| 「今日AIに聞ける回数を使い切りました」 | 1日の上限に達しました。翌日(協定世界時の0時)に戻ります |
| `画面がビルドされていません` | `uv run --locked npm --prefix frontend run build` を実行します |
| ポートが使用中 | Docker では `.env` の `APP_PORT`、uv では環境変数 `PORT` を変えます |
| 記録が消えた | ブラウザのデータの消去や、プライベートモードの終了で消えます。サーバーには残っていません |

解決しないときは、Issue の「不具合の報告」で知らせてください。

## 文書

| 読み手 | 文書 |
|---|---|
| 使う人 | [ユーザーマニュアル](docs/user-manual.md) |
| 動かす人 | [運用マニュアル](docs/operations-manual.md) |
| 開発に参加する人 | [貢献のしかた](.github/CONTRIBUTING.md)、[セキュリティ](.github/SECURITY.md) |


## 変更履歴

[CHANGELOG.md](CHANGELOG.md) にあります。

## 開発者・ライセンス・謝辞

- 開発: [c0c25027](https://github.com/c0c25027)、[c0c25023bf](https://github.com/c0c25023bf)、[c0c2506576](https://github.com/c0c2506576)、[c0c25039ae](https://github.com/c0c25039ae)
- ライセンス: [MIT License](LICENSE)
- 画像: このリポジトリの植物、アイコン、利用場面の画像は、すべて生成AI(Gemini)で作成しました。写っている人は実在しません。植物は、実物と違うところがあります。
- 使っているライブラリ: 画面に含めたライブラリ(React など)のライセンスは、ビルドした画面の `licenses.md` にあります。
- 植物の判定(完全版): The image-based plant species identification service used, is based on the Pl@ntNet recognition API (<https://my.plantnet.org/>).
