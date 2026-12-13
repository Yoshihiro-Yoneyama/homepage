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

| 文書 | 中身 |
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

起動の順序は `db`（healthy）→ `migrate`（マイグレーションを適用して終了）→ `backend-a` と `backend-b` です。マイグレーションはアプリでは行いません。`migrate` コンテナ（Flyway）が `migration/sql` を適用します。コンテナの中では `/flyway/migrations` に置き、環境変数 `FLYWAY_LOCATIONS` で場所を指定します。Flyway 13 は既定の `/flyway/sql` から読むと、将来は読まなくなるかもしれないという警告を出すためです。場所をコマンドの引数（`-locations`）で書くと、`docker compose run --rm migrate info` のようにコマンドを差し替えたときに場所が消え、マイグレーションが見つからなくなるので、環境変数にしています。

## テスト

```shell
./gradlew test
```

- テストは Testcontainers で PostgreSQL を起動するので、Docker が必要です
- PostgreSQL のイメージは、ルートの `docker-compose.yaml` の `db` から読み取ります。バージョンは compose の 1 か所だけで管理し、本番とテストをそろえます
- テスト用の DB には、Flyway が `migration/sql` を適用します（Flyway の依存はテストだけにあります）
- Rancher Desktop（VZ）では、`TESTCONTAINERS_HOST_OVERRIDE` に VM のアドレスを設定する必要があります。IntelliJ から実行するときは、実行設定のテンプレートの環境変数に設定します

## 動かすときの設定

- **ヘルスチェック**：Actuator は health（中身の詳細は出さない）と、Prometheus が数字を読む prometheus だけを出します（[monitoring/README.md](../monitoring/README.md)）。`docker-compose.yaml` の backend のヘルスチェックが、コンテナの中から `GET /actuator/health` を呼び、`"status":"UP"` を確かめます。イメージに curl も wget もないので、bash の `/dev/tcp` で HTTP のリクエストを送ります。Traefik は `/api/` だけを backend に渡すので、`/actuator` は外からは届きません
- **リードモデルができるまでは「準備中」**：記事のリードモデルを一度最後まで作り終えるまで、health は `OUT_OF_SERVICE`（503）を返します（`PostReadModelReadiness`）。Docker のヘルスチェックは healthy にならず、Traefik もリクエストを送りません。理由は [docs/design.md](docs/design.md) の「リードモデルの作り直し」にあります
- **起動を待つ時間**：Pi では Spring Boot の起動に時間がかかるので、最初の 180 秒は失敗しても数えません（`start_period`）。その間も 5 秒ごとに確かめるので、起動したらすぐに healthy になります（`start_interval`）
- **2 台で動かします**：backend は `backend-a` と `backend-b` の 2 台で、Traefik が振り分けます（[traefik/README.md](../traefik/README.md)）。セッションは DB にあり、投影はチェックポイントの行を `SKIP LOCKED` で取り合い、画像は同じボリュームを使うので、どちらの台がリクエストを受けても同じ結果になります。1 台ずつの入れ替えは `scripts/rolling-update.sh` で行います
- **止めるときは、先に振り分け先から外れます**：止める合図を受けると、health を `OUT_OF_SERVICE` にして、`homepage.shutdown.drain-delay` の間はリクエストを受け続けます（`ShutdownDrain`）。その間に Traefik のヘルスチェック（2 秒ごと）がこの台を外します。Compose では 5 秒（`HOMEPAGE_SHUTDOWN_DRAIN_DELAY`）、Traefik のいない開発とテストでは 0 秒です。health の `OUT_OF_SERVICE` は、Spring Boot 4 が既定で health に含める readiness の状態（`ReadinessState.REFUSING_TRAFFIC`）で出します
- **そのあと、処理中のリクエストを終えてから止まります**：`server.shutdown: graceful` で、新しいリクエストを受けるのをやめ、処理中のものを最大 20 秒（`spring.lifecycle.timeout-per-shutdown-phase`）待ちます。外れるのを待つ 5 秒と合わせて 25 秒で、Compose が強制的に終わらせる 30 秒（`stop_grace_period`）より短くしています
- **転送元のヘッダー**：`server.request.header.forwarded.strategy: web-server` で、Tomcat が手前の中継（家の中や Docker のネットワークの IP アドレス）からの `X-Forwarded-For` と `X-Forwarded-Proto` を受け取ります。公開したあとも、元の IP アドレスと、元が HTTPS だったことが分かります。Spring Boot 4.2 で、以前の `server.forward-headers-strategy: native` から名前が変わりました。`ForwardedHeadersTests` が、実際に HTTP で `X-Forwarded-Proto: https` を送り、HTTPS として扱われること（Spring Security の HSTS のヘッダーが付くこと）を確かめます。設定の名前を間違えても起動時に何も言われないので、動きで確かめています

## 未決事項

- **画像の保存先**：画像を扱うときに決めます
- **リードモデルの自動の作り直し**：コードにプロジェクションの版の番号を持たせ、起動時に DB の記録と違えば作り直す仕組みです。リードモデルの列を変えたくなったときに作ります。それまでは、作り直しの SQL を手で流します
- **プロジェクションが止まったことの通知**：今はエラーのログだけです
