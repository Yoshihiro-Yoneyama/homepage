# homepage

Raspberry Pi 5 の上で動かす、個人のホームページ（ブログと自己紹介）です。Docker、nginx、Traefik、イベントソーシングと CQRS などを学ぶために、小さなサイトをあえて本番に近い形で作っています。

## 構成

```mermaid
flowchart LR
  user["ブラウザ"]
  cloudflare["Cloudflare<br/>HTTPS、管理画面の Access"]

  subgraph pi["Raspberry Pi 5（Docker Compose）"]
    cloudflared["cloudflared<br/>トンネルを張る"]
    traefik["Traefik<br/>入口、振り分け、回数制限"]
    web["web（nginx）<br/>画面と画像を配る"]
    subgraph backend["backend（Spring Boot）"]
      a["backend-a"]
      b["backend-b"]
    end
    db[("PostgreSQL<br/>イベントストア、リードモデル、<br/>セッション、プロフィール、<br/>運営者情報")]
    images[("画像のボリューム")]
    migrate["migrate（Flyway）<br/>起動のときに 1 回"]
    backup["バックアップ（cron）<br/>restic"]
    monitoring["Prometheus、Grafana<br/>メトリクスを集めて見る"]
  end

  r2[("Cloudflare R2")]
  hc["Healthchecks.io"]
  uptime["UptimeRobot<br/>5 分ごとに外から開く"]

  user -->|"HTTPS"| cloudflare
  uptime -.->|"/api/posts"| cloudflare
  cloudflare -->|"トンネル<br/>（Pi から張ったもの）"| cloudflared
  cloudflared --> traefik
  traefik -->|"/api/"| backend
  traefik -->|"それ以外"| web
  backend --> db
  backend -->|"書き込む"| images
  web -->|"読み取り専用"| images
  migrate --> db
  db & images --> backup
  backup -->|"暗号化して毎晩送る"| r2
  backup -.->|"成功と失敗を通知する"| hc
  monitoring -.->|"メトリクスを読む"| backend
  monitoring -.->|"メトリクスを読む"| traefik
```

- backend は 2 台で、Traefik が振り分けます。1 台ずつ入れ替える（ローリングアップデート）ので、backend を更新するときもサイトは止まりません（[traefik/README.md](traefik/README.md)）
- 読者のリクエストは Cloudflare から、Pi の cloudflared がつないだトンネルを通って届きます。家のルーターのポートは開けていません（[docs/cloudflare.md](docs/cloudflare.md)）
- バックアップは毎晩 3:30 に動きます（[scripts/README.md](scripts/README.md)）
- Pi ごと止まったときは、Pi の中の Grafana から通知を出せません。外の UptimeRobot が気付いて、メールで通知します（[monitoring/README.md](monitoring/README.md) の「通知」）

## どこを読むか

| 場所 | 内容 | 対象 |
|---|---|---|
| [backend/](backend/README.md) | API と業務のロジック。設計は [design.md](backend/docs/design.md)、API は [api.md](backend/docs/api.md) | backend の変更 |
| [frontend/](frontend/README.md) | 画面（React） | 画面の変更 |
| [web/](web/README.md) | 画面と画像を配る nginx、セキュリティのヘッダー | ヘッダーや配り方の変更 |
| [traefik/](traefik/README.md) | 入口の振り分け、回数制限、アクセスログ、backend の 1 台ずつの入れ替え | 振り分けや入れ替えの変更 |
| [e2e/](e2e/README.md) | 本物の構成での通しの確認（Playwright） | E2E の実行と追加 |
| [monitoring/](monitoring/README.md) | 動作をメトリクスとログで集めて見て、異常があればスマホに通知する（Prometheus、Loki、Grafana、ntfy） | Pi の状態の確認 |
| [scripts/](scripts/README.md) | Pi への取り込みと入れ替え（`deploy.sh`）、バックアップと復元 | Pi へのデプロイ、バックアップの変更、Pi の再構築 |
| [docs/raspberry-pi.md](docs/raspberry-pi.md) | Pi の設定（SSH、自動更新、動かし方） | Pi の再構築 |
| [docs/cloudflare.md](docs/cloudflare.md) | 公開のための Cloudflare の設定（トンネル、Access、HTTPS、外からの死活監視） | 公開の設定の変更、Pi の再構築 |
| `migration/sql/` | DB のマイグレーション（Flyway） | DB の形の変更 |
| `api/openapi.json` | API の仕様書。backend のテストが作り、frontend が型を作る | API の変更 |

## 動かす

| したいこと | 手順 |
|---|---|
| Mac で全体を動かす | `.env.example` を写して `.env` を作り、空の `POSTGRES_PASSWORD` に値を書いてから、`docker compose up -d --build`。Grafana も動かすときは、空の `GRAFANA_ADMIN_PASSWORD` と `NTFY_TOPIC` にも値を書きます（[docs/raspberry-pi.md](docs/raspberry-pi.md) の「動かし方」）。`COMPOSE_PROFILES=public` は書きません。Mac で cloudflared が動くと、本番の読者のリクエストの一部が Mac に届くためです |
| 画面を開発する | [frontend の「起動」](frontend/README.md) |
| backend を開発する | [backend の「起動」と「テスト」](backend/README.md) |
| 通しで確認する | `cd e2e && npm test`（[e2e/README.md](e2e/README.md)） |
| Pi に出す | Pi で `scripts/deploy.sh`。取り込んで、変わったものだけを入れ替える（[scripts/README.md](scripts/README.md)） |

## リポジトリ全体の決まり

- **コードにはコメントを書きません**：意図は名前、型、テストで表します。設計の理由は部品ごとの README と `backend/docs/` に書きます
- **秘密の値は Git に入れません**：秘密の値は `.env` に、バックアップの鍵は Pi の `/etc/homepage/` に置きます。`.env` に書く値は [docs/raspberry-pi.md](docs/raspberry-pi.md) の「動かし方」にあります。Git に入る `.env.example` は Mac で動かすための見本です。本番の値は入れません

## CI（GitHub Actions）

| ワークフロー | 動くとき | 流すもの |
|---|---|---|
| `backend.yml` | `backend/`、`migration/`、`api/`、`docker-compose.yaml` が変わった push とプルリクエスト | `./gradlew test`（アーキテクチャテスト、Testcontainers を使うテスト、OpenAPI の仕様書のずれの検出） |
| `frontend.yml` | `frontend/`、`api/`、`web/` が変わった push とプルリクエスト | 検査、ビルド、テスト |
| `e2e.yml` | Actions の画面から手で動かしたとき | E2E（[e2e/README.md](e2e/README.md) の「CI」） |
| `scripts.yml` | `scripts/`、`e2e/scripts/`、compose のファイルが変わった push とプルリクエスト | shellcheck、`deploy.sh` の判断のテスト、compose のファイルが読めるかの確認 |
| `runtime-support.yml` | 毎月 1 日 | ランタイムの版の見張り（下の節） |

- **Markdown だけの変更では動きません**（`"!**/*.md"`）：README を直すたびにテストを流さないためです
- **権限は読むことだけ**：`permissions: contents: read` にしています。チェックアウトした認証情報も残しません（`persist-credentials: false`）。CI が動かすのはリポジトリのコードなので、書き込みの権限を渡さないためです
- **秘密の値を使いません**：テストに秘密の値は不要です。外部の人のプルリクエストのコードを強い権限で動かす `pull_request_target` も使いません
- **アクションはコミットの SHA で固定します**：`v7` のようなタグは、持ち主が内容を差し替えられます。SHA で固定すると、確認した版のコードだけが動きます。更新は Dependabot が提案します
- **Gradle Wrapper の確認**（`backend.yml`）：`gradle/actions/setup-gradle` が、`gradle-wrapper.jar` が正規のものかを確認します
- **失敗したとき**（`backend.yml`、`e2e.yml`）：テストの結果のレポートを、7 日間アーティファクトとして残します

### ランタイムの版の見張り

`.github/workflows/runtime-support.yml` が、毎月 1 日に、Node.js、Java（Temurin）、PostgreSQL の版を確認します。Dependabot は、これらのメジャーの更新を提案しない設定にしているので、その代わりの見張りです。

- **確認すること**：リポジトリで使っている版（`web/Dockerfile`、`backend/Dockerfile`、`docker-compose.yaml`）と、[endoflife.date](https://endoflife.date) のサポート期間を比べます（`.github/scripts/check_runtime_support.py`）
  - Node.js と Java は、新しい LTS の版が使えるようになったら通知します。LTS でない版（Node の奇数の版、Java の 26 や 27 など）は通知しません
  - PostgreSQL は、新しいメジャーの版が出たら通知します
  - どれも、今の版のサポートが 180 日以内に終わるなら通知します
- **通知方法**：GitHub の Issue を作ります。同じ題名の Issue が開いていれば、作りません。Issue を見たら、リリースノートを確認してから、手で上げます
- **権限**：このワークフローだけが、Issue を作る権限（`issues: write`）を持ちます。決まった時間に動くだけなので、外部のプルリクエストのコードは動きません
- **手で動かす**：GitHub の Actions の画面から、`workflow_dispatch` で今すぐ確認できます。手元では `python3 .github/scripts/check_runtime_support.py --dry-run` で、Issue を作らずに結果だけを表示します

### Dependabot

Gradle、npm、Docker、Docker Compose、GitHub Actions の依存の更新を、週に 1 回、プルリクエストで提案させます。プルリクエストのテストは、CI が流します。対象の場所と除外は `.github/dependabot.yml` にあります。

- **公開から 7 日待つ**：新しい版は、公開から 7 日たってから提案させます（`cooldown`）。乗っ取られたパッケージが公開されても、多くは数日で見つかって取り下げられるためです
- **jOOQ のコード生成は除外**：`jooq-meta-extensions` と `jooq { version }` は、Spring Boot が管理する jOOQ の版とそろえる必要があります。Dependabot は片方しか上げないので、除外して、Spring Boot を上げるときに手でそろえます
- **Node のメジャーの更新は手で行う**：Node は偶数の版だけが長期サポート（LTS）で、奇数の版は短期間でサポートが終わります。Dependabot は奇数の版も提案するので、Node のイメージ（`web/Dockerfile`）と、`frontend/` と `e2e/` の `@types/node` のメジャーの更新は提案させません。新しい LTS が出たら、イメージと型をそろえて手で上げます
- **`frontend/tools/openapi/` の TypeScript は、7 への更新だけ提案させない**：型の生成は TypeScript 6 のままにする必要があります（[frontend/README.md](frontend/README.md) の「起動」）
- **Postgres のメジャーの更新は手で行う**：18 から 19 のような更新は、データの移行が必要です。compose のイメージはテストにも使われるので、気づかないうちに上がらないようにしています
