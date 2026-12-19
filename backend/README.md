# homepage-backend

homepage のバックエンドです。Java と Spring Boot（Spring MVC）で作っています。構成には、ドメイン駆動設計（DDD）のオニオンアーキテクチャと、コマンドとクエリを分ける CQRS を採用しています。記事の集約だけは、イベントソーシングで実装します。

| 対象 | バージョン |
|---|---|
| Java（toolchain） | 25 |
| Spring Boot | 4.2（Spring Framework 7、Spring Security 7、Jackson 3） |
| jOOQ | 3.21（`nu.studer.jooq` プラグインで、`migration/sql` からコード生成） |
| PostgreSQL | 18 |
| Flyway | 13（`migrate` コンテナで適用） |
| Gradle | 9.9（wrapper） |
| テスト | JUnit、Testcontainers 2、ArchUnit |
| その他 | Lombok、Bean Validation、Spring Session JDBC |

| 文書 | 内容 |
|---|---|
| この README | 起動、テスト、動かすときの設定 |
| [docs/api.md](docs/api.md) | API、エラー、認証の流れ |
| [docs/design.md](docs/design.md) | 用語、ドメインモデル、コードの書き方、アーキテクチャ、イベントソーシング、CQRS、jOOQ のコード生成 |

## 参考にしている書籍

- ドメイン駆動設計 モデリング/実装ガイド
- 実践ドメイン駆動設計
- ドメイン駆動設計をはじめよう
- ドメイン駆動設計 サンプルコード&FAQ

## 起動

リポジトリのルートで、すべてのコンテナを起動します。API は Traefik を通して http://localhost:8080/api/ で呼べます。

```shell
docker compose up -d --build
```

DB のポートは `127.0.0.1:5432` だけに出します。手元の DB のクライアントから内容を見るためです。同じネットワークのほかの機械からも接続できると、そこからパスワードを試せてしまうので、ほかの機械には出しません。

起動の順序は `db`（healthy）→ `migrate`（マイグレーションを適用して終了）→ `backend-a` と `backend-b` です。マイグレーションはアプリでは行いません。`migrate` コンテナ（Flyway）が `migration/sql` を適用します。コンテナの中では `/flyway/migrations` に置き、環境変数 `FLYWAY_LOCATIONS` で場所を指定します。Flyway 13 は既定の `/flyway/sql` から読むと、将来は読まなくなるかもしれないという警告を出すためです。場所をコマンドの引数（`-locations`）で書くと、`docker compose run --rm migrate info` のようにコマンドを差し替えたときに場所が消え、マイグレーションが見つからなくなるので、環境変数にしています。

## テスト

```shell
./gradlew test
```

- テストは Testcontainers で PostgreSQL を起動するので、Docker が必要です
- PostgreSQL のイメージは、ルートの `docker-compose.yaml` の `db` から読み取ります。バージョンは compose の 1 か所だけで管理し、本番とテストをそろえます
- テスト用の DB には、Flyway が `migration/sql` を適用します（Flyway の依存はテストだけにあります）

## 書き方をそろえる

Java のコードは google-java-format の形にそろえます。Spotless で整形と検査を行い、CI でも `spotlessCheck` を流します。形がずれていると CI が失敗するので、コミットの前に次を実行します。

```shell
./gradlew spotlessApply
```

- 人が書き方を気にしなくてよいように、機械で決まる形にしています。読みやすさのために手で改行を整えても、整形で元に戻ります
- IntelliJ IDEA では、google-java-format のプラグインを入れると、保存のときに同じ形にそろえられます
- 142 ファイルを一度に整形したコミットは、`.git-blame-ignore-revs` に書いてあります。GitHub の blame はこのコミットを飛ばし、その前に行を書いたコミットを表示します。手元の `git blame` でも飛ばすには、一度だけ `git config blame.ignoreRevsFile .git-blame-ignore-revs` を実行します

## 動かすときの設定

- **ヘルスチェック**：Actuator は health（内容の詳細は出さない）と、Prometheus がメトリクスを読む prometheus だけを出します（[monitoring/README.md](../monitoring/README.md)）。`docker-compose.yaml` の backend のヘルスチェックが、コンテナの中から `GET /actuator/health` を呼び、`"status":"UP"` を確認します。イメージに curl も wget もないので、bash の `/dev/tcp` で HTTP のリクエストを送ります。Traefik は `/api/` だけを backend に渡すので、`/actuator` は外からは届きません
- **リードモデルができるまでは「準備中」**：記事のリードモデルを一度最後まで作り終えるまで、health は `OUT_OF_SERVICE`（503）を返します（`PostReadModelReadiness`）。Docker のヘルスチェックは healthy にならず、Traefik もリクエストを送りません。理由は [docs/design.md](docs/design.md) の「リードモデルの再構築」にあります
- **起動を待つ時間**：Pi では Spring Boot の起動に時間がかかるので、最初の 180 秒は失敗しても数えません（`start_period`）。その間も 5 秒ごとに確認するので、起動したらすぐに healthy になります（`start_interval`）。180 秒のあとは 30 秒ごとに確認し、3 回続けて失敗すると unhealthy にします。起動してから 4 分半（180 秒と、30 秒 × 3 回）で healthy にならなければ、失敗と分かります
- **2 台で動かします**：backend は `backend-a` と `backend-b` の 2 台で、Traefik が振り分けます（[traefik/README.md](../traefik/README.md)）。セッションは DB にあり、投影はチェックポイントの行を `SKIP LOCKED` で取り合い、画像は同じボリュームを使うので、どちらの台がリクエストを受けても同じ結果になります。1 台ずつの入れ替え（ローリングアップデート）は `scripts/rolling-update.sh` で行います
- **止めるときは、先に振り分け先から外れます**：止める合図を受けると、health を `OUT_OF_SERVICE` にして、`homepage.shutdown.drain-delay` の間はリクエストを受け続けます（`ShutdownDrain`）。その間に Traefik のヘルスチェック（2 秒ごと）がこの台を外します。Compose では 5 秒（`HOMEPAGE_SHUTDOWN_DRAIN_DELAY`）、Traefik のいない開発とテストでは 0 秒です。health の `OUT_OF_SERVICE` は、Spring Boot 4 が既定で health に含める readiness の状態（`ReadinessState.REFUSING_TRAFFIC`）で出します
- **そのあと、処理中のリクエストを終えてから止まります**：`server.shutdown: graceful` で、新しいリクエストを受けるのをやめ、処理中のものを最大 20 秒（`spring.lifecycle.timeout-per-shutdown-phase`）待ちます。外れるのを待つ 5 秒と合わせて 25 秒で、Compose が強制的に終わらせる 30 秒（`stop_grace_period`）より短くしています
- **転送元のヘッダー**：外からのリクエストは Cloudflare Tunnel と Traefik を通り、HTTP で backend に届きます。そのままでは、backend から見える相手は Traefik の IP アドレスで、元が HTTPS だったことも分かりません。`server.request.header.forwarded.strategy: web-server` で、Tomcat が手前の中継（家の中や Docker のネットワークの IP アドレス）からの `X-Forwarded-For` と `X-Forwarded-Proto` を受け取り、元の IP アドレスと HTTPS を読み取ります。Spring Boot 4.2 で、以前の `server.forward-headers-strategy: native` から名前が変わりました。`ForwardedHeadersTests` が、実際に HTTP で `X-Forwarded-Proto: https` を送り、HTTPS として扱われること（Spring Security の HSTS のヘッダーが付くこと）を確認します。設定の名前を間違えても起動時に何も言われないので、動作で確認しています
