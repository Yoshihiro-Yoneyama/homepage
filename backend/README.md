# homepage-backend

homepage のバックエンドです。Java と Spring Boot（Spring MVC）で作っています。構成には、ドメイン駆動設計（DDD）のオニオンアーキテクチャと、コマンドとクエリを分ける CQRS を採用しています。記事の集約だけは、イベントソーシングで実装します。

> この README は設計方針です。ここに書いた構成は、これから実装します。今ある `post` パッケージ（`/api/posts`）と `posts` テーブルは、DB との接続を確かめるための仮の実装です。この方針に沿って置き換え、`posts` テーブルは新しいマイグレーションで削除します。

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

## 参考にしている書籍

- ドメイン駆動設計 モデリング/実装ガイド
- 実践ドメイン駆動設計
- ドメイン駆動設計をはじめよう
- ドメイン駆動設計 サンプルコード&FAQ

## 起動

リポジトリのルートで、すべてのコンテナを起動します。API は nginx を通して http://localhost:8080/api/ で呼べます。

```shell
docker compose up -d --build
```

起動の順序は `db`（healthy）→ `migrate`（マイグレーションを適用して終了）→ `backend` です。マイグレーションはアプリでは行いません。`migrate` コンテナ（Flyway）が `migration/sql` を適用します。コンテナの中では `/flyway/migrations` に置き、環境変数 `FLYWAY_LOCATIONS` で場所を指定します。Flyway 13 は既定の `/flyway/sql` から読むと、将来は読まなくなるかもしれないという警告を出すためです。場所をコマンドの引数（`-locations`）で書くと、`docker compose run --rm migrate info` のようにコマンドを差し替えたときに場所が消え、マイグレーションが見つからなくなるので、環境変数にしています。

## テスト

```shell
./gradlew test
```

- テストは Testcontainers で PostgreSQL を起動するので、Docker が必要です
- PostgreSQL のイメージは、ルートの `docker-compose.yaml` の `db` から読み取ります。バージョンは compose の 1 か所だけで管理し、本番とテストをそろえます
- テスト用の DB には、Flyway が `migration/sql` を適用します（Flyway の依存はテストだけにあります）
- Rancher Desktop（VZ）では、`TESTCONTAINERS_HOST_OVERRIDE` に VM のアドレスを設定する必要があります。IntelliJ から実行するときは、実行設定のテンプレートの環境変数に設定します

### CI（GitHub Actions）

`main` への push とプルリクエストで、`.github/workflows/backend.yml` が `./gradlew test` を流します。アーキテクチャテスト、Testcontainers を使うテスト、OpenAPI の仕様書のずれの検出も、ここで動きます。

- **動くとき**：`backend/`、`migration/`、`api/`、`docker-compose.yaml`、このワークフロー自身が変わったときだけです。フロントエンドだけの変更では動きません。Markdown（`*.md`）だけの変更でも動きません。README を直すたびにテストを流さないためです
- **権限は読むことだけ**：`permissions: contents: read` にしています。チェックアウトした認証情報も残しません（`persist-credentials: false`）。CI が動かすのはリポジトリのコードなので、書き込みの権限を渡さないためです
- **秘密の値を使いません**：テストに秘密の値は不要です。外部の人のプルリクエストのコードを強い権限で動かす `pull_request_target` も使いません
- **アクションはコミットの SHA で固定します**：`v7` のようなタグは、持ち主が中身を差し替えられます。SHA で固定すると、確かめた版のコードだけが動きます。更新は Dependabot が提案します
- **Gradle Wrapper の確認**：`gradle/actions/setup-gradle` が、`gradle-wrapper.jar` が正規のものかを確かめます
- **失敗したとき**：テストの結果のレポートを、7 日間アーティファクトとして残します

### ランタイムの版の見張り

`.github/workflows/runtime-support.yml` が、毎月 1 日に、Node.js、Java（Temurin）、PostgreSQL の版を確かめます。Dependabot は、これらのメジャーの更新を提案しない設定にしているので、その代わりの見張りです。

- **確かめること**：リポジトリで使っている版（`web/Dockerfile`、`backend/Dockerfile`、`docker-compose.yaml`）と、[endoflife.date](https://endoflife.date) のサポート期間を比べます（`.github/scripts/check_runtime_support.py`）
  - Node.js と Java は、新しい LTS の版が使えるようになったら知らせます。LTS でない版（Node の奇数の版、Java の 26 や 27 など）は知らせません
  - PostgreSQL は、新しいメジャーの版が出たら知らせます
  - どれも、今の版のサポートが 180 日以内に終わるなら知らせます
- **知らせ方**：GitHub の Issue を作ります。同じ題名の Issue が開いていれば、作りません。Issue を見たら、リリースノートを確かめてから、手で上げます
- **権限**：このワークフローだけが、Issue を作る権限（`issues: write`）を持ちます。決まった時間に動くだけなので、外部のプルリクエストのコードは動きません
- **手で動かす**：GitHub の Actions の画面から、`workflow_dispatch` で今すぐ確かめられます。手元では `python3 .github/scripts/check_runtime_support.py --dry-run` で、Issue を作らずに結果だけを表示します

### Dependabot

`.github/dependabot.yml` で、依存の更新を週に 1 回、プルリクエストで提案させます。プルリクエストのテストは、CI が流します。

| 対象 | 場所 | 扱い |
|---|---|---|
| Gradle | `backend/` | マイナーとパッチの更新は、1 つのプルリクエストにまとめる |
| npm | `frontend/` | 同上 |
| Docker | `backend/Dockerfile`、`web/Dockerfile` | ベースのイメージ |
| Docker Compose | `docker-compose.yaml` | Postgres のメジャーの更新は提案させない |
| GitHub Actions | `.github/workflows/` | SHA で固定したアクションの更新を、まとめて提案する |

- **公開から 7 日待つ**：新しい版は、公開から 7 日たってから提案させます（`cooldown`）。乗っ取られたパッケージが公開されても、多くは数日で見つかって取り下げられるためです
- **jOOQ のコード生成は除外**：`jooq-meta-extensions` と `jooq { version }` は、Spring Boot が管理する jOOQ の版とそろえる必要があります。Dependabot は片方しか上げないので、除外して、Spring Boot を上げるときに手でそろえます
- **Node のメジャーの更新は手で行う**：Node は偶数の版だけが長期サポート（LTS）で、奇数の版は短期間でサポートが終わります。Dependabot は奇数の版も提案するので、Node のイメージ（`web/Dockerfile`）と `@types/node` のメジャーの更新は提案させません。新しい LTS が出たら、イメージと型をそろえて手で上げます
- **Postgres のメジャーの更新は手で行う**：18 から 19 のような更新は、データの移行が必要です。compose のイメージはテストにも使われるので、気づかないうちに上がらないようにしています

## 用語

| 用語 | 意味 |
|---|---|
| コマンド | 状態を変更するユースケース。`application/<集約>/command` の下に置く |
| クエリ | 状態を変更しない読み取りのユースケース。`application/<集約>/query` の下に置く |
| 振る舞い | 集約のメソッドのうち、状態を変更するもの（例：`publish()`）。ドメインイベントを発生させる |
| 適用する | ドメインイベントの内容で、集約の状態を更新すること（`apply`） |
| 復元する | イベントストアから読んだイベントを、古い順にすべて適用して集約を組み立てること |
| プロジェクション | ドメインイベントを読んで、リードモデルを更新する処理 |
| 公開ページ | だれでも見られるページ |
| 管理画面 | 管理者だけが使えるページ。管理者はサイトの持ち主 1 人です |

## API

| メソッド | パス | 認証 | 内容 | 成功 |
|---|---|---|---|---|
| POST | `/api/login` | 不要 | 管理者のログイン。セッションを作り、CSRF トークン `{ headerName, token }` を返す | 200 |
| POST | `/api/logout` | 必要 | ログアウト（セッションを破棄） | 204 |
| GET | `/api/admin/session` | 必要 | ログイン中かを確かめ、CSRF トークン `{ headerName, token }` を返す。管理画面を読み込み直したときに使う | 200 |
| POST | `/api/admin/posts` | 必要 | 記事を下書きとして作る。本文は `{ slug, title, body, tags }` | 201 |
| PUT | `/api/admin/posts/{id}` | 必要 | 記事を編集する。`If-Match` が必要。本文は `{ slug, title, body, tags }` | 200 |
| POST | `/api/admin/posts/{id}/publish` | 必要 | 記事を公開する。`If-Match` が必要。本文はなし | 200 |
| POST | `/api/admin/posts/{id}/unpublish` | 必要 | 記事を非公開にする。`If-Match` が必要。本文はなし | 200 |
| DELETE | `/api/admin/posts/{id}` | 必要 | 記事を削除する。`If-Match` が必要 | 200 |
| GET | `/api/admin/posts?cursor={cursor}&minPosition={position}` | 必要 | 削除していないすべての記事の一覧。状態を含み、更新日時の新しい順 | 200 |
| GET | `/api/admin/posts/{id}?minPosition={position}` | 必要 | 編集画面用の記事 1 件。本文とバージョンを含む。バージョンを `ETag` でも返す | 200 |
| GET | `/api/admin/read-models/posts?minPosition={position}` | 必要 | 記事のリードモデルの状態だけを、待たずに返す | 200 |
| GET | `/api/posts?cursor={cursor}&tag={tag}` | 不要 | 公開中の記事の一覧。最初に公開した日時の新しい順。`tag` で絞り込める | 200 |
| GET | `/api/posts/{slug}` | 不要 | 公開中の記事 1 件。本文を含む | 200 |
| GET | `/api/profile` | 不要 | プロフィール。まだ登録していなければ 404 | 200 |
| GET | `/api/admin/profile` | 必要 | 編集画面用のプロフィール。`{ version, profile }`。バージョンを `ETag` でも返す | 200 |
| PUT | `/api/admin/profile` | 必要 | プロフィールの登録と更新。初めては `If-None-Match: *`、更新は `If-Match` が必要。本文は `{ name, bio, links, career }` | 200 |
| POST | `/api/admin/images` | 必要 | 画像を保存する。`multipart/form-data` の `file` に JPEG か PNG を 10MB まで。`{ url, width, height }` と、`Location` で公開する URL（`/images/{hash}.{jpg|png}`）を返す | 201 |

- API のパスは `/api` で始めます。管理用の API は `/api/admin` の下に置き、まとめて認証で守ります
- 記事のコマンドは、成功すると `{ id, version, position }` を返します。`version` は操作したあとの記事のバージョン、`position` は追記したイベントのイベントストアでの通し番号です。追記するイベントがなかったとき（公開中の記事をもう一度公開したときなど）は、`position` は 0 です
- 記事を作ると、201 と `Location` ヘッダーで記事の URL（`/api/admin/posts/{id}`）を返します。`Location` は記事の場所だけを示し、`minPosition` を含みません。作った直後に読むときは、応答の `position` を `minPosition` に付けます
- **楽観ロックは、HTTP の条件付きリクエストで行います**：記事やプロフィールを読む API と、変更する API は、今のバージョンを `ETag` ヘッダー（例：`"3"`）で返します。変更する API には、画面が読んだときの `ETag` を `If-Match` ヘッダーで渡します。表示したあとにほかで変更されていれば、412 の `VERSION_CONFLICT` になります。古い画面のまま保存して、新しい内容を黙って上書きするのを防ぐためです。画面は、応答の `ETag` を次の操作の `If-Match` に渡します
- **`If-Match` がなければ 428 の `PRECONDITION_REQUIRED` です**：バージョンを確かめずに上書きする操作を受け付けないためです
- **`If-Match` は、`"1"` 以上の整数の強い ETag だけを受け付けます**：`W/"3"`（弱い ETag）、`*`、複数の ETag、引用符のない値、`"0"` は、400 の `VALIDATION_FAILED`（項目は `If-Match`）です。`"0"` を受け付けると、プロフィールの初めての登録と区別できなくなるためです
- **プロフィールを初めて作るときは `If-None-Match: *` です**：HTTP の「まだ存在しないときだけ作る」という意味です。すでにあれば 412 です。`If-Match` と `If-None-Match` を両方渡すと、400 です
- **バージョンを本文にもヘッダーにも書かない**：リクエストの本文には、バージョンを書きません。両方にあると、どちらを信じるかで迷うためです。応答の本文の `version` は、画面での表示用に残しています
- **バージョンをクエリパラメーターや本文で渡さないので、DELETE も本文が要りません**：DELETE の本文は、プロキシなどで捨てられることがあります
- 状態を変える操作は、`/publish` のように操作ごとのパスにします。パスが、ユースケースとイベントの名前に対応します
- 失敗したときの応答は、「エラー」の節を参照してください

### API の仕様書（OpenAPI）

API の仕様書を、OpenAPI 3.1 の形で `api/openapi.json`（リポジトリの直下）に置きます。画面は、この仕様書から TypeScript の型を生成して API を呼びます。

- **版**：3.1 です。null になり得ることを、JSON Schema と同じ書き方（`type` に `null` を含める）で表せるためです。3.2 は、使っている springdoc、swagger-core、openapi-typescript が、まだ対応していません
- **生成のしかた**：springdoc が、controller と、リクエストとレスポンスの record から生成します。`./gradlew updateOpenApi` で書き出します
- **ずれの検出**：`OpenApiSpecTests` が、今のコードから生成した仕様書と、コミット済みの `api/openapi.json` を比べます。違えばテストが失敗します。API を変えたら、`./gradlew updateOpenApi` を実行して、仕様書も一緒にコミットします。仕様書の差分で、API の変化を確かめられます
- **必須と null**：レスポンスの項目は、JSON に必ず出るので、すべて必須です。`@Nullable` の項目だけ、型に `null` を足します（例：`"type": ["string", "null"]`）。リクエストの項目も、すべて必須として書きます。`@Nullable` で `@NotNull` のない項目（経歴の終わりの年月）だけが、`null` を送れます。生成される TypeScript の型は、`end: string | null` のような形になります
- **エラー**：すべての API の `default` の応答に、Problem Details（`application/problem+json`）の `Problem` を書きます。`code` には `ApiError` の一覧を、`errors` には項目ごとのエラーを書きます
- **認証**：管理用の API（`/api/admin/**` と `/api/logout`）には、セッションの Cookie（`SESSION`）を書きます。GET 以外には、CSRF のヘッダー（`X-CSRF-TOKEN`）も書きます。ログアウトは Spring Security が受け付けるので、springdoc は見つけられません。仕様書には手で足しています
- **本番では公開しません**：`/v3/api-docs` は、`springdoc.api-docs.enabled` を `false` にして無効にしています。テストのときだけ有効にします。Swagger UI は入れていません。API の一覧を外に見せて、攻撃の手がかりを与えないためです。`ApiDocsExposureTests` が、本番の設定で 404 になることを確かめます
- **リポジトリを公開しても問題ありません**：仕様書に書かれているのは、ソースコードから分かることと同じです。秘密の値や個人情報は入りません

### 記事の参照

- **ページ分け（カーソル方式）**：一覧は 1 回に 20 件です。件数は API から変えられません。応答は `{ posts, nextCursor }` です。続きがあれば、`nextCursor` を次のリクエストの `cursor` に渡します。最後なら `nextCursor` は `null` です。全体の件数は数えません。画面は「もっと見る」で続きを読みます。何ページ目かに飛ぶことはできません
- **カーソルの中身**：最後に返した記事の並び順の値です。公開用は「最初に公開した日時と slug」、管理用は「更新日時と ID」を、Base64URL にしたものです。続きは「その記事より後」を `(日時, slug または ID) < (?, ?)` の形で探します（キーセット方式）。何件目からでも速く、読んでいる途中に記事が公開されたり更新されたりしても、重複も抜けも起きません。ページ番号（オフセット）方式では、途中で記事が増えると、前のページの記事がもう一度出てしまいます
- **公開用のカーソルに ID を入れない理由**：カーソルは Base64 なので、誰でも中身を読めます。記事の ID は UUID v7 で、作った日時が読み取れます。公開用の API は ID を返さないので、日時が同じ記事の並びは、公開しても困らない slug で決めます
- **カーソルは署名しません**：カーソルは「どこから読むか」を示すだけです。書き換えられても、公開用で見えるのは公開中の記事だけです。形式が正しくなければ、400 の `VALIDATION_FAILED`（項目は `cursor`）です
- **インデックス**：並び順に合わせたインデックスを、マイグレーション（V7）で作ります。公開用は公開中の記事だけを対象にする部分インデックスです
- **公開用の一覧に本文は含めません**：一覧で返すのは slug、タイトル、タグ、最初に公開した日時、更新日時です
- **公開していない記事は見せません**：下書き、非公開、削除済みの記事は、公開用の API ではどれも `POST_NOT_FOUND` です。存在するかどうかも外から分からないようにするためです。ID とバージョンも返しません
- **本文は Markdown のまま返します**：HTML に変えるのは画面です。そのとき、HTML をサニタイズして、本文に書かれたスクリプトが動かないようにします（XSS 対策）
- **公開用の参照は、ブラウザには毎回確かめさせ、共有キャッシュには 1 分だけ使わせます**：`GET /api/posts`、`GET /api/posts/{slug}`、`GET /api/profile` は、`Cache-Control: max-age=0, public, s-maxage=60` を返します。ブラウザは使うたびにサーバーに確かめるので、非公開にした記事が読者の画面に残りません。Cloudflare のような共有キャッシュは、同じ応答を 1 分間使い回せます。そのため、公開したあとは、公開や編集が読者に見えるまでに最大で 1 分ほどかかります（リードモデルへの反映とは別の遅れです）。最初は `max-age=60` にしましたが、ブラウザも 1 分間使い回すので、非公開にした記事が読み込み直しても見え続け、E2E が失敗しました
- **同じ内容なら 304 を返します**：公開用の参照は本文のハッシュから `ETag` を作ります（`ShallowEtagHeaderFilter`）。ブラウザが `If-None-Match` で同じ値を送れば、本文を返さずに 304 にします。管理用の API の `ETag`（バージョン）とは別の仕組みで、管理用の API には付けません
- **失敗した応答と管理用の API は、キャッシュさせません**：404 などの応答と、`/api/admin` の応答は、Spring Security の既定の `Cache-Control: no-cache, no-store, max-age=0, must-revalidate` のままです

### 保存した直後の管理画面の表示

プロジェクションは非同期なので、保存した直後は、リードモデルがまだ古いことがあります。管理用の参照の応答には、リードモデルの状態を付けます。

```json
{ "posts": [...], "nextCursor": null, "readModel": { "status": "LAGGING" } }
```

| `readModel.status` | 意味 |
|---|---|
| `CAUGHT_UP` | `minPosition` まで反映されている |
| `LAGGING` | まだ反映されていない |
| `HALTED` | プロジェクションが止まっている |

- 画面は、コマンドが返した `position` を、次の参照の `minPosition` に渡します。参照は、反映されるまで最大 1 秒待ってから返します。普段は待たずに `CAUGHT_UP` になります
- 1 秒で追いつかなければ、エラーにせず、今あるデータを `LAGGING` と一緒に返します。画面は「保存した内容を反映しています」と表示し、`GET /api/admin/read-models/posts?minPosition=...` を 1〜2 秒ごとに呼びます。`CAUGHT_UP` になったら「更新があります」とボタンを出し、押されたら読み込み直します。編集中の内容が勝手に入れ替わらないよう、自動では読み込み直しません
- 止まっていれば、待たずに `HALTED` を返します。画面は「反映が止まっています」と表示します
- 古いデータのまま編集して保存しても、`If-Match` のバージョンが合わないので `VERSION_CONFLICT` になります。新しい内容を黙って上書きすることはありません
- 1 件の参照で記事が見つからないとき、追いついていなければ `READ_MODEL_LAGGING` か `READ_MODEL_HALTED`（503）を返します。作ったばかりでまだ反映されていないだけかもしれないためです。追いついているのに見つからなければ `POST_NOT_FOUND` です

## 動かすときの設定

- **ヘルスチェック**：Actuator は既定のまま health だけを出します（中身の詳細は出しません）。`docker-compose.yaml` の backend のヘルスチェックが、コンテナの中から `GET /actuator/health` を呼び、`"status":"UP"` を確かめます。イメージに curl も wget もないので、bash の `/dev/tcp` で HTTP のリクエストを送ります。Traefik は `/api/` だけを backend に渡すので、`/actuator` は外からは届きません
- **リードモデルができるまでは「準備中」**：記事のリードモデルを一度最後まで作り終えるまで、health は `OUT_OF_SERVICE`（503）を返します（`PostReadModelReadiness`）。Docker のヘルスチェックは healthy にならず、Traefik もリクエストを送りません。理由は「リードモデルの作り直し」にあります
- **起動を待つ時間**：Pi では Spring Boot の起動に時間がかかるので、最初の 180 秒は失敗しても数えません（`start_period`）。その間も 5 秒ごとに確かめるので、起動したらすぐに healthy になります（`start_interval`）
- **2 台で動かします**：backend は `backend-a` と `backend-b` の 2 台で、Traefik が振り分けます（`traefik/README.md`）。セッションは DB にあり、投影はチェックポイントの行を `SKIP LOCKED` で取り合い、画像は同じボリュームを使うので、どちらの台がリクエストを受けても同じ結果になります。1 台ずつの入れ替えは `scripts/rolling-update.sh` で行います
- **止めるときは、先に振り分け先から外れます**：止める合図を受けると、health を `OUT_OF_SERVICE` にして、`homepage.shutdown.drain-delay` の間はリクエストを受け続けます（`ShutdownDrain`）。その間に Traefik のヘルスチェック（2 秒ごと）がこの台を外します。Compose では 5 秒（`HOMEPAGE_SHUTDOWN_DRAIN_DELAY`）、Traefik のいない開発とテストでは 0 秒です。health の `OUT_OF_SERVICE` は、Spring Boot 4 が既定で health に含める readiness の状態（`ReadinessState.REFUSING_TRAFFIC`）で出します
- **そのあと、処理中のリクエストを終えてから止まります**：`server.shutdown: graceful` で、新しいリクエストを受けるのをやめ、処理中のものを最大 20 秒（`spring.lifecycle.timeout-per-shutdown-phase`）待ちます。外れるのを待つ 5 秒と合わせて 25 秒で、Compose が強制的に終わらせる 30 秒（`stop_grace_period`）より短くしています
- **転送元のヘッダー**：`server.request.header.forwarded.strategy: web-server` で、Tomcat が手前の中継（家の中や Docker のネットワークの IP アドレス）からの `X-Forwarded-For` と `X-Forwarded-Proto` を受け取ります。公開したあとも、元の IP アドレスと、元が HTTPS だったことが分かります。Spring Boot 4.2 で、以前の `server.forward-headers-strategy: native` から名前が変わりました。`ForwardedHeadersTests` が、実際に HTTP で `X-Forwarded-Proto: https` を送り、HTTPS として扱われること（Spring Security の HSTS のヘッダーが付くこと）を確かめます。設定の名前を間違えても起動時に何も言われないので、動きで確かめています

## エラー

エラーは、RFC 9457 の Problem Details（`application/problem+json`）で返します。エラーの種類は `code` で表します。

```json
{ "type": "about:blank", "title": "Bad Request", "status": 400, "code": "VALIDATION_FAILED",
  "errors": [{ "field": "title", "code": "INVALID" }] }
```

- 利用者に見せるメッセージは、画面の責務です。バックエンドは `detail` を返さず、画面は `code` からメッセージを作ります
- 項目ごとのエラーは `errors` で返します。項目のコードは、必須の項目がない `REQUIRED` と、値の制約に反する `INVALID` の 2 つです。文字数の上限などの具体的な制約は、画面も入力の検査のために知っています
- 値オブジェクトは 1 つずつ作るので、`errors` に入るのは最初に違反した項目だけです。必須の項目の欠け（Bean Validation）は、まとめて返します

| ステータス | コード | 起きるとき |
|---|---|---|
| 400 | `VALIDATION_FAILED` | 必須の項目がない、値の制約に反する |
| 400 | `MALFORMED_REQUEST` | JSON として読めない |
| 400 | `BAD_REQUEST` | そのほかの不正なリクエスト |
| 401 | `AUTHENTICATION_REQUIRED` | ログインしていない、セッションの期限が切れた |
| 401 | `LOGIN_FAILED` | ログイン ID かパスワードが違う |
| 403 | `CSRF_TOKEN_INVALID` | ログインしているが、CSRF トークンがない、または不正 |
| 403 | `ACCESS_DENIED` | そのほかの権限の不足 |
| 404 | `NOT_FOUND` | パスが存在しない |
| 404 | `POST_NOT_FOUND` | 記事がない。ID が UUID の形式でない場合も含む |
| 404 | `PROFILE_NOT_FOUND` | プロフィールをまだ登録していない |
| 405 | `METHOD_NOT_ALLOWED` | 許可していない HTTP メソッド |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | 受け付けない Content-Type |
| 415 | `IMAGE_FORMAT_UNSUPPORTED` | 画像が JPEG でも PNG でもない（ファイルの先頭のバイトで判断する） |
| 422 | `IMAGE_UNREADABLE` | JPEG や PNG の形だが、壊れていて読めない（CMYK の JPEG もここに入る） |
| 413 | `IMAGE_TOO_LARGE` | 画像の画素数が 4,000 万を超える |
| 413 | `UPLOAD_TOO_LARGE` | アップロードしたファイルが 10MB を超える |
| 409 | `POST_SLUG_DUPLICATED` | ほかの記事が使っている slug |
| 409 | `POST_SLUG_LOCKED` | 公開したことのある記事の slug を変えようとした |
| 409 | `POST_NOT_PUBLISHED` | 下書きの記事を非公開にしようとした |
| 409 | `POST_DELETED` | 削除した記事を操作しようとした |
| 412 | `VERSION_CONFLICT` | `If-Match` のバージョンが今のバージョンと違う。画面が表示したあとに、ほかで変更された。`If-None-Match: *` で作ろうとしたが、すでにある |
| 428 | `PRECONDITION_REQUIRED` | 変更する API に `If-Match`（プロフィールでは `If-Match` か `If-None-Match`）がない |
| 429 | `TOO_MANY_REQUESTS` | `/api/login` を同じ IP アドレスから続けて呼んだ。backend ではなく、手前の Traefik が返す（`traefik/README.md`） |
| 503 | `READ_MODEL_LAGGING` | 管理用の 1 件の参照で、記事がまだリードモデルに反映されていない |
| 503 | `READ_MODEL_HALTED` | 管理用の 1 件の参照で、記事が見つからず、プロジェクションが止まっている |
| 500 | `INTERNAL_ERROR` | 予期しないエラー。詳細はログにだけ残す |

- CSRF の検査で失敗しても、ログインしていなければ `AUTHENTICATION_REQUIRED` を返します。Spring Security は、ログインを確かめる前に CSRF トークンを確かめます。セッションの期限が切れると CSRF トークンも消えるので、そのままでは期限切れが 403 になり、画面がログインし直しを促せないためです
- 存在しない記事と、形式の違う ID は、どちらも `POST_NOT_FOUND` にします。外から区別させないためです。公開用の参照の、形式の違う slug も同じです

### エラーの変換の流れ

| 順 | レイヤー | 役割 |
|---|---|---|
| 1 | domain | 違反の内容を持つ例外を投げる。`InvalidValueException` はどの値かを、`PostRuleViolationException` は理由の enum を持つ |
| 2 | application | `UseCaseFailures.classify` が、domain と application の例外を、domain の型を含まない失敗の種類（`UseCaseFailureKind`）に分類する |
| 3 | presentation | `ApiExceptionHandler` が、失敗の種類をステータスとコード（`ApiError`）に変換する。Spring Security の 401 と 403 も、同じ部品で書き出す |

- presentation は domain に依存しないので、domain の例外を直接は見ません。分類を application に置くのはそのためです
- 分類できない例外は、JDK のライブラリが投げた `IllegalArgumentException` も含めて、すべて `INTERNAL_ERROR` にします。内部のメッセージが応答に出ないようにするためです
- 理由の enum と失敗の種類は、`switch` 式で変換します。理由を足して変換を書き忘れると、コンパイルエラーになります
- 例外のクラスを足して `UseCaseFailures.classify` に書き忘れると、何も言われずに `INTERNAL_ERROR` になります。例外の種類が閉じていないので、`switch` に `default` が必要になり、コンパイラが検出できないためです。そこで `UseCaseFailuresTest` が、domain と application にあるすべての例外のクラスに、分類の対応があるかを確かめます。分類しないことが正しい例外は、テストの `INTENTIONALLY_UNCLASSIFIED` に並べます

### 認証の流れ

認証はセッション（Cookie）で行います。ログインに成功すると、API はセッションを作り、CSRF トークンを返します。以降の状態を変更するリクエストでは、セッション Cookie と CSRF トークンのヘッダーの両方が必要です。

```mermaid
sequenceDiagram
  participant W as web（管理画面）
  participant C as AuthController<br/>（presentation）
  participant M as AuthenticationManager<br/>（DaoAuthenticationProvider）
  participant L as AdminCredentialLookup<br/>（application）
  participant R as AdminAccountRepository<br/>（infrastructure）

  W->>C: POST /api/login { loginId, password }
  C->>M: 認証
  M->>L: findByLoginId
  L->>R: findByLoginId
  R-->>L: AdminAccount
  L-->>M: 管理者の ID とパスワードのハッシュ
  M-->>C: 成功（principal = 管理者の ID）
  C->>C: セッション ID を付け替え、CSRF トークンを作り直す
  C-->>W: 200 { headerName, token }<br/>Set-Cookie: SESSION

  W->>C: POST /api/admin/...<br/>Cookie: SESSION<br/>X-CSRF-TOKEN: token
  Note over C: Spring Security がセッションと CSRF トークンを検証
  C-->>W: コントローラーの結果（未認証なら 401、CSRF トークンが不正なら 403）
```

#### ログイン

- `/api/login` だけは CSRF トークンなしで受け付けます
- 認証の失敗は、アカウントが存在しない場合も含めてすべて 401 にします。アカウントの有無を外から区別させないためです。形式が正しくないログイン ID（空白だけ、100 文字を超えるなど）も、400 ではなく 401 にします
- 認証には Spring Security の `DaoAuthenticationProvider` を使います。アカウントが存在しない場合も、ダミーのパスワードでハッシュを計算するので、応答時間の差からアカウントの有無はわかりません
- ログインに成功したら、セッション ID を付け替えます。ログイン前のセッション ID を攻撃者に固定される攻撃（セッション固定攻撃）を防ぐためです
- ログインに成功したら、CSRF トークンも作り直します。ログインし直すと、古いトークンは使えなくなります
- 返す CSRF トークンは、毎回違う値でマスクしたものです。レスポンスの圧縮を使ってトークンを推測する攻撃（BREACH）を防ぐためです
- 未認証のリクエストをセッションに保存する機能（リクエストキャッシュ）は使いません

#### セッション

- セッションは、Spring Session JDBC で PostgreSQL に保存します。backend を複数動かしても、どの backend でも同じセッションを読めます。backend を再起動しても、管理者はログアウトされません
- セッションのテーブル（`homepage_auth.spring_session`、`homepage_auth.spring_session_attributes`）は、ほかのテーブルと同じく `migration/sql` のマイグレーションで作ります。Spring Session にテーブルを自動で作らせる設定は使いません。アプリのコードからは使わないので、jOOQ の生成からは外しています
- セッションは、30 分のあいだ操作がなければ期限が切れます（`server.servlet.session.timeout: 30m`）。セッションは再起動しても消えないので、盗まれたときに使われる期間を短くするためです
- 期限の切れたセッションは、Spring Session が定期的に削除します
- セッションの Cookie には、`HttpOnly`、`Secure`、`SameSite=Strict` を付けます。この属性は、設定ファイルではなく、コードの `CookieSerializer` で指定します。Spring Boot は、組み込みサーバーで動くときと、そうでないとき（テストの MOCK 環境や WAR の配備）で、Cookie の設定を読む場所が変わるためです。コードで指定すれば、どの環境でも同じ属性になります
- ブラウザからは nginx を通して同じオリジンで呼ぶので、本番では CORS の設定は不要です

#### 最初の管理者

最初の管理者は、backend の起動時に環境変数 `ADMIN_LOGIN_ID` と `ADMIN_PASSWORD_HASH` から作ります。

- 管理者が 1 人もいないときだけ作り、すでにいるときは何もしません。同じログイン ID がすでにあれば何もしないので、backend を同時に複数起動しても二重には作られません
- 環境変数には平文のパスワードではなく、bcrypt のハッシュを `{bcrypt}` を付けて渡します。パスワードのハッシュをマイグレーションに書くと、Git に残るためです
- 片方だけを指定したときや、ハッシュの形式が違うときは、backend は起動しません
- 2 つとも空なら、管理者は作りません
- 環境変数を変えても、作成済みの管理者のパスワードは変わりません
- ハッシュの方式は bcrypt です。Argon2id は、暗号ライブラリ（BouncyCastle）の追加が必要なので使っていません

ハッシュは次のコマンドで作ります。パスワードは対話式で入力するので、シェルの履歴に残りません。

```shell
docker run --rm -it httpd:2.4-alpine htpasswd -nBC 12 ""
```

出力された文字列から先頭の `:` を除き、`{bcrypt}` を付けて `.env` に書きます。値は必ず一重引用符で囲みます。囲まないと、Docker Compose がハッシュの中の `$` を変数として解釈し、ハッシュが壊れます。二重引用符でも壊れます。

```shell
ADMIN_LOGIN_ID=admin
ADMIN_PASSWORD_HASH='{bcrypt}$2y$12$...'
```

## ドメインモデル

公開ページと管理画面の違いは、ドメインでは分けません。リードモデルで分けます。公開ページ用のリードモデルには公開中の記事だけを入れ、管理画面用のリードモデルには下書きも入れます。

| 対象 | 保存のしかた |
|---|---|
| 記事 | イベントソーシング |
| プロフィール | 通常のテーブル（1 行だけ） |
| 管理者アカウント | 通常のテーブル |

プロフィールと管理者アカウントには、個人情報が入ります。イベントは削除できないので、個人情報を持つものはイベントソーシングの対象にしません。

### 記事

Zenn や Qiita のような技術ブログの記事です。本文は Markdown で書きます。

```mermaid
stateDiagram-v2
  [*] --> 下書き: PostDrafted
  下書き --> 公開中: PostPublished
  公開中 --> 非公開: PostUnpublished
  非公開 --> 公開中: PostPublished
  下書き --> 削除済み: PostDeleted
  公開中 --> 削除済み: PostDeleted
  非公開 --> 削除済み: PostDeleted
```

| イベント | 起きたこと |
|---|---|
| `PostDrafted` | 記事が下書きとして作られた。slug、タイトル、本文、タグを持つ |
| `PostEdited` | slug、タイトル、本文、タグのどれかが変わった。変更後の全体を持つ |
| `PostPublished` | 記事が公開された |
| `PostUnpublished` | 記事が非公開に戻った |
| `PostDeleted` | 記事が削除された |

| 項目 | 制約 |
|---|---|
| slug | URL に使う記事の名前（例：`/posts/onion-architecture-intro`）。英小文字と数字をハイフンでつないだ 3〜50 文字。ハイフンは先頭、末尾、連続には使えない。全記事で重複しない。一度公開したら変更できない |
| タイトル | 1〜100 文字 |
| 本文 | Markdown。1〜100,000 文字 |
| タグ | 1 記事に 0〜5 個。1 個は空白を含まない 1〜30 文字。前後の空白を除いて英字を小文字にそろえるので、`Java` と `java` は同じタグになる。同じタグは重複しない |

- 記事は必ず下書きとして作ります。下書きの画面がない最初の版では、管理画面の「公開」で、作成と公開を続けて行います。最初から下書きの状態があるので、下書きの画面を足してもイベントの形は変わりません
- 削除済みの記事は、編集も公開も非公開もできません。削除しても、本文はイベントストアに残ります
- 文字数は、Unicode のコードポイントで数えます。絵文字も 1 文字です
- すでにその状態になっている操作では、イベントを発生させません。公開中の記事の公開、非公開の記事の非公開、削除済みの記事の削除、内容が変わらない編集がこれにあたります。同じ操作を繰り返しても、結果が変わらないようにするためです
- 下書きの記事は、非公開にできません。まだ公開していないためです
- slug の重複は、集約だけでは検査できません。集約は、ほかの記事の slug を知らないためです。`homepage_command.post_slugs` テーブル（`slug` が主キー）に、イベントの追記と同じトランザクションで slug を登録します。ほかの記事が使っている slug なら `DuplicateSlugException` を投げ、409 の `POST_SLUG_DUPLICATED` を返します
- slug を変更すると、元の slug はほかの記事が使えるようになります。削除した記事の slug は、登録したまま残ります。削除した記事の URL を、別の記事が引き継がないようにするためです
- slug を一度公開したら変えないのは、公開した URL を切らないためです
- Markdown から HTML への変換は、表示する側で行います。変換した HTML はサニタイズします。本文に書いたスクリプトが公開ページで動くのを防ぐためです
- 画像はイベントストアの外に保存し、本文からは URL で参照します。画像を扱うようになっても、イベントの形は変わりません
- 予約投稿は、あとから `PostScheduled` を足して実装します

### プロフィール

サイトの持ち主のプロフィールです。1 件だけ持ちます。

| 項目 | 制約 |
|---|---|
| 名前 | 前後の空白を除いて 1〜50 文字 |
| 自己紹介 | Markdown。0〜5,000 文字 |
| リンク | 0〜10 個。表示名は 1〜30 文字。URL は `https://` で始まり、ホストがあり、ユーザー名やパスワードを含まない 2,000 文字までの URL |
| 経歴 | 0〜30 件。1 件は、始まりの年月、終わりの年月（今も続くなら空）、組織（1〜100 文字）、役割（0〜100 文字）、説明（0〜1,000 文字）。終わりは始まりより前にできない |

- **個人情報は Git に入れません**：プロフィールの中身は、管理画面から入力して DB に保存します。初期データを SQL や設定ファイルで用意することもしません。リポジトリを公開しても、個人情報が出ないようにするためです。DB のバックアップも Git に入れません
- **ログに出しません**：`Profile` と、参照の Output の `toString` は、中身を出さずにバージョンだけを出します
- **リンクは `https://` だけ**：`javascript:` などの URL を許すと、リンクを押したときにスクリプトが動きます（XSS）。画面で防ぐだけでなく、サーバーでも受け付けません。`http://` も、通信が暗号化されないので受け付けません
- **メールアドレスは載せません**：公開ページに載せると、収集されてスパムが届くためです。連絡先は、SNS や GitHub のリンクで代わりにします。`mailto:` のリンクも受け付けません
- **写真はまだ載せません**：画像の仕組みは記事のために作りました（「画像」の節）。プロフィールの写真は、ガイドの付録としてあとで足します
- **1 件だけ**：テーブルの主キーを `id = 1` に固定する CHECK 制約で、2 件目を作れないようにしています。集約は ID を持ちません
- **楽観ロック**：保存するときに、画面が読んだときのバージョンを `If-Match` で渡します。まだ登録していなければ、代わりに `If-None-Match: *` を渡します（application には、期待するバージョン 0 として渡ります）。違えば `VERSION_CONFLICT` です。同時に初めて保存しても、2 つ目は主キーの重複で書き込めず、`VERSION_CONFLICT` になります
- **リンクと経歴は JSONB の列**：プロフィールはいつも全体を一緒に読み書きするので、別のテーブルに分けません。保存した JSON は、読むときに値オブジェクトで検査します

### 画像

記事の本文に貼る画像です。イベントソーシングにはせず、ファイルと、情報だけを持つテーブル（`homepage_image.images`）で扱います。画像は作ったら変わらないので、変更の履歴を持つ意味がないためです。

- **置き場所はファイルです**：Docker のボリューム `images` に置き、nginx が直接配ります。backend は `HOMEPAGE_IMAGES_DIR`（Compose では `/var/lib/homepage/images`）に書き、nginx は同じボリュームを読み取り専用で `/usr/share/nginx/images` に載せます
- **置き場所は差し替えられます**：application の `ImageStorage` と `ImageProcessor` はインターフェースで、ファイルに書く実装（`FileSystemImageStorage`）と ImageIO で処理する実装（`JavaImageProcessor`）は infrastructure にあります。R2 などに移すときは、`ImageStorage` の実装を足し、nginx の `/images/` の行き先を変え、ファイルを `rclone` などでそのままコピーします。本文に書いた URL は変わりません
- **名前は、処理したあとの中身の SHA-256 です**：同じ画像を二度保存しても 1 つのままで、中身が変わらない限り URL も変わりません。そのため、nginx は `Cache-Control: public, max-age=31536000, immutable` で配れます
- **受け取った画像は、読み込んでから書き出し直します**：撮影場所などのメタデータ（EXIF）が消え、画像に見せかけた別のファイル（中にスクリプトを含む SVG や HTML など）も残りません。形式は、ファイル名や Content-Type ではなく、ファイルの先頭のバイトで判断します
- **写真の向きは、書き出す前に反映します**：スマートフォンの写真は、画素は横向きのまま、EXIF の Orientation で「90 度回して表示する」と書いています。EXIF を消すと向きの情報も消えるので、先に画素を回します。ImageIO は Orientation を読まないので、`ExifOrientation` が JPEG の APP1 から自前で読みます。外から来るデータなので、すべての読み取りで範囲を確かめ、少しでもおかしければ「向きの指定なし」として扱います
- **大きさの制限**：ファイルは 10MB まで（Spring の multipart の設定と、nginx の `client_max_body_size 11m`）。画素数は 4,000 万まで。画素数は、画像を展開する前にヘッダーから読んで確かめます。小さなファイルで巨大な画像を作り、メモリを使い切らせる攻撃（解凍爆弾）を防ぐためです。幅が 1,600px を超える画像は、縦横比を保って縮めます
- **形式は JPEG と PNG だけです**：書き出すときも同じ形式にします。JPEG の品質は 0.85 です。PNG は透明を保ちます。WebP と HEIC は、ImageIO が読めないので受け付けません
- **ファイルは一時ファイルに書いてから名前を変えます**：書きかけのファイルが配られないようにするためです。権限は `rw-r--r--` にします。一時ファイルの既定の権限（`rw-------`）のままだと、別のユーザーで動く nginx が読めません
- **ボリュームの持ち主**：backend のイメージで `/var/lib/homepage/images` を `app` の持ち物として作っておきます。空の名前付きボリュームは、最初に載せたコンテナのその場所の持ち主と権限を引き継ぐので、backend（`app` ユーザー）が書けます
- **ファイルを書いてから、情報をテーブルに入れます**：テーブルへの書き込みが失敗すると、ファイルだけが残ります。名前が中身のハッシュなので、同じ画像をもう一度保存すれば同じファイルを使い、害はありません。逆の順番だと、テーブルにあるのにファイルがない状態になり得ます
- **使われなくなった画像は消しません**：本文から画像を消しても、ファイルは残ります。消す仕組みは、必要になったら作ります
- **バックアップ**：画像は DB の外にあるので、`pg_dump` には入りません。step 7 の外部へのバックアップで、ボリューム `images` も対象にします。それまでは練習用の画像だけを使います

### ID

集約の ID は UUID v7 です。ID は集約ごとに型を分け、別の集約の ID を渡すとコンパイルエラーになるようにします。

```java
Id<Post> id = idGenerator.generate();
Id<Post> parsed = Id.of("01a22916-1e8d-792d-bc48-b77efaa4ba3c");
```

- `Id`、型の上限に使う `Aggregate`、ID を作るインターフェースの `IdGenerator` は domain に置きます
- UUID v7 を作る実装（`UuidV7IdGenerator`）は infrastructure に置きます。JDK 25 には UUID v7 を生成する API がないので、自前で実装しています。現在時刻と乱数を読むので、domain には置きません
- すべての集約が同じ `IdGenerator` を使います。集約ごとに ID の作り方を変えないので、リポジトリごとに ID を作るメソッドは持たせません
- ID は application が `IdGenerator` から受け取り、集約を作るメソッド（例：`Post.draft`）に渡します
- ID は DB ではなく Java で生成します。集約を作るイベントは ID を持つので、保存する前に ID が決まっている必要があります
- application は内部で `Id` を使いますが、Input と Output にはプリミティブな型（文字列）を使います
- Java はジェネリクスの型を実行時に消すので、`Id<Post>` と `Id<Image>` を引数にとる同じ名前のメソッドは定義できません。実行時に ID から集約の種類はわからないので、イベントストアの `aggregate_type` で区別します

## コードの書き方

### イミュータブル

クラスは、原則としてイミュータブルにします。

- フィールドはすべて `final` にします。値を変えたいときは、新しいオブジェクトを作って返します
- コレクションは、`List.copyOf` などで変更できないものにしてから持ちます
- 繰り返しには、`for` 文と `while` 文を使いません。Stream で書きます。値を積み上げる処理は `reduce` や `Gatherers.fold` で書き、ローカル変数に再代入しません。この規則は ArchUnit では検査できないので、レビューで確かめます
- 状態による分岐は、enum に対する `switch` 式で書きます。`default` は書きません。状態を足したときに、対応していない分岐がコンパイルエラーになるためです
- `if` 文は、入力を検査して例外を投げるときにだけ使います。値を選ぶだけの分岐は、条件演算子（`? :`）の式で書きます
- 値オブジェクトとイベントは record にします。集約は record にしません。record の `equals` は全フィールドを比べますが、集約は ID で区別するものだからです

### 完全コンストラクタ

オブジェクトは、コンストラクタを抜けた時点で完全な状態にします。

- コンストラクタで、すべてのフィールドに値を入れ、制約を検査します。制約を満たさない値では、オブジェクトを作れません
- 値を後から埋めるための setter や、引数のないコンストラクタは作りません

### null と空

目指すのは、Kotlin の `String` と `String?` のように、null になり得るかどうかを型で区別し、コンパイルのときに誤りを止めることです。Java では、次の 4 つを組み合わせて実現します。

| 道具 | 役割 |
|---|---|
| JSpecify（`@NullMarked`、`@Nullable`） | null を許さないことを既定にし、許す場所にだけ印を付ける |
| NullAway | その約束を、コンパイルのときに守らせる。違反はコンパイルエラーになる |
| `Optional` | domain と application で、あってもなくてもよい値を型で表す |
| `Objects.requireNonNull` | 実行時の最後の守り。JSON の変換などで入る null を止める |

- パッケージごとに、`package-info.java` で JSpecify の `@NullMarked` を付けます。付け忘れは、アーキテクチャテストが検出します
- NullAway は、Error Prone の仕組みの上で、`@NullMarked` のパッケージだけを検査します（JSpecify モード）。null を返す、`@Nullable` の値を確かめずに使う、空かもしれない `Optional` に `get()` を呼ぶ、といった誤りをコンパイルエラーにします。jOOQ の生成コードは検査しません。テストでは、AssertJ の `isNotNull()` などの検査も、null の確認として扱います
- 注釈と NullAway は、実行時には働きません。そのため、domain のコンストラクタでは `Objects.requireNonNull` で null を拒否します。null を渡して、この守りを確かめるテストでは、そのテストのメソッドにだけ `@SuppressWarnings("NullAway")` を付けます
- 空を許さない値は、値オブジェクトのコンストラクタで検査します（例：`Title` は空白だけの文字列を拒否する）。その型を使うことで、null でも空でもないことが保証されます
- Bean Validation の `@NotBlank` などは、presentation の DTO でだけ使います。バリデーターを呼ばないと検査されないので、domain の保証には使えません

あってもなくてもよい値の書き方は、層によって分けます。

| 場所 | 書き方 | 理由 |
|---|---|---|
| domain、application の Input と Output | `Optional`（record の要素と戻り値） | 値がないかもしれないことを型に出し、使う側に扱いを書かせるため。ただし、値がないことを状態として表せるなら、状態ごとに型を分けることを先に考えます |
| メソッドの引数 | `Optional` を使わない | 呼ぶ側が `Optional` で包む手間が増え、null の `Optional` も渡せてしまうため。必要なら、メソッドを分けます |
| presentation の DTO（リクエストとレスポンス） | `@Nullable` | JSON の null とそのまま対応させるため。Bean Validation の `@NotNull` で必須を検査するため（`@NotNull @Nullable String` は、「読み込んだ直後は null かもしれないが、検査で必須にする」という意味です）。OpenAPI の仕様書に、必須かどうかを正しく出すため |
| 外部との境界（設定の読み込み、保存する JSON の形、jOOQ の列） | `@Nullable` | Spring、Jackson、jOOQ が null を入れてくるため |

境界では、層を進むときに変換します。controller は `Optional.ofNullable(request.end())` で Input に渡し、Output の `Optional` は `orElse(null)` でレスポンスに変えます。

### 参照透過

domain のメソッドは、同じ引数なら必ず同じ結果を返すようにします。

- domain は、現在時刻、乱数、ID の生成を自分で読みません。現在時刻は `Instant now` として、ID は `Id` として引数で受け取ります
- 現在時刻と ID は、application が `Clock` と `IdGenerator` から取得して渡します
- 業務の規則に反したときは例外を投げます。同じ入力なら必ず同じ例外になるので、結果が入力だけで決まる性質は保たれます
- application と infrastructure は、DB の読み書きなどの副作用を扱う場所なので、参照透過にすることは求めません

### Lombok

Lombok は、業務の意味を持たない定型のコードを消すためにだけ使います。

| 注釈 | domain 以外 | domain |
|---|---|---|
| `@RequiredArgsConstructor` | 使う。Spring の Bean のコンストラクタインジェクションに使う | 使わない |
| `@Slf4j` | 使う | 使わない |
| そのほかすべて（`@Getter`、`@Builder`、`@With`、`@Value`、`@Data`、`@NonNull` など） | 使わない | 使わない |

- domain で使わないのは、生成されたコードが見えないと、完全コンストラクタで保証している内容を読み取れなくなるためです
- `@Builder` を使わないのは、必須の項目を書き忘れてもコンパイルが通り、実行するまで気づけないためです。引数の取り違えは、引数を値オブジェクトの型に分けることで、コンパイル時に防ぎます
- `@With` を使わないのは、手で書いたコンストラクタの引数の順序とフィールドの順序が違うと、同じ型の値を黙って取り違えるためです
- この規則は、`lombok.config` で守らせます。`backend/lombok.config` は、許可していない注釈をコンパイルエラーにします。`domain` のディレクトリの `lombok.config` は、`@RequiredArgsConstructor` とロガーの注釈もコンパイルエラーにします
- 設定に載っていない注釈が増えたときに備えて、domain のソースに `lombok` の文字列がないことを `DomainSourceTest` でも確かめます

### コメント

ソースコードには、原則としてコメントを書きません。

- 意図は、名前、型、テストで表します。たとえば、ビット操作の数値には名前の付いた定数を使います。守りたい振る舞いは、テストの名前で表します
- コードを読んでもわからない理由があるときだけ、コメントを書きます。たとえば、ライブラリの不具合を避けるための書き方です
- 設計の理由など長い説明は、コメントではなく、この README などのドキュメントに書きます

## アーキテクチャ

### レイヤーの依存（オニオンアーキテクチャ）

レイヤーは同心円の形に並びます。中心が domain で、依存は必ず外側から内側に向かいます。domain は他のどのレイヤーにも依存しません。

```mermaid
flowchart TB
  subgraph outer["外側"]
    P["presentation<br/>コントローラー、DTO、認証"]
    I["infrastructure<br/>イベントストア、リードモデル（jOOQ）"]
    subgraph app["application"]
      A["ユースケース<br/>command / query / projection"]
      subgraph dom["domain（中心）"]
        D["集約、値オブジェクト、ドメインイベント<br/>リポジトリのインターフェース"]
      end
    end
  end

  P --> A
  A --> D
  I -. 実装する .-> D
  I -. 実装する .-> A
```

| レイヤー | パッケージ | 置くもの |
|---|---|---|
| presentation | `yoneyama.dev.homepage.presentation` | コントローラー、リクエストとレスポンスの DTO、認証・セキュリティの設定 |
| application | `yoneyama.dev.homepage.application` | ユースケースと、プロジェクションとクエリが使うインターフェース（イベントの読み出し、リードモデルの読み書き）。構成は「application の構成」を参照 |
| domain | `yoneyama.dev.homepage.domain` | 集約、値オブジェクト、ドメインイベント、リポジトリのインターフェース、`Id`、`IdGenerator` |
| infrastructure | `yoneyama.dev.homepage.infrastructure` | domain と application のインターフェースの実装（jOOQ、UUID v7 の生成）、イベントのシリアライズ、Bean の設定 |
| lib | `yoneyama.dev.homepage.lib` | レイヤーに依存しない汎用の型。どのレイヤーからも使える |

### application の構成

application は、一番上を集約で分け、その下を `command`、`query`、`projection` に分けます。ユースケースごとにディレクトリを作ります。

```
application/
  post/
    command/
      draftpost/
        DraftPost.java          ユースケース
        DraftPostInput.java     入力
        DraftPostOutput.java    出力
    query/
      PostReadModels.java       query の中で共有するもの
      listpublishedposts/
      findpublishedpost/
      listadminposts/
      findadminpost/
      checkpostreadmodel/
    projection/
      PostEventStream.java      projection の中で共有するインターフェース
      projectposts/
      haltpostprojection/
      resumepostprojection/
  admin/
    command/
      registerinitialadmin/
    query/
      findadmincredentials/
```

- 一番上を集約で分けるのは、集約ごとに作りが違うためです。記事はイベントソーシングで、リードモデルとプロジェクションがあります。管理者は通常のテーブルで、プロジェクションはありません
- ユースケースのクラス名は「動詞＋目的語」にします（例：`DraftPost`、`FindAdminCredentials`）。`Service` は付けません
- ユースケースが公開するメソッドは `execute` だけです
- Input と Output は、そのユースケースのディレクトリに置き、ほかのユースケースと共有しません。値を返さないユースケースは、Output を作りません
- ユースケースどうしは互いに使いません。共有したいものは、1 つ上の階層（例：`post/query/`）に置きます
- query は、状態を変更しない読み取りです。記事の query は、リードモデルだけを読みます。管理者のように、リードモデルがない集約の query は、domain のリポジトリから読みます

### リポジトリ

リポジトリは、集約を入れておくコレクションに見立てたものです。インターフェースは domain に置き、infrastructure で実装します。

- リポジトリは、集約の出し入れだけをします。業務の判断は、集約かユースケースが行います
- 画面に合わせた検索（例：公開中の記事をタグで絞って新しい順に並べる）は、リポジトリに足しません。リードモデルを読む query が担当します

メソッドの名前は、集約の保存の方式で決まります。

| 保存の方式 | 対象 | 読み出し | 作成と変更 | 削除 |
|---|---|---|---|---|
| イベントソーシング | 記事 | `findById` | `append` | `append` |
| 通常のテーブル | 管理者、プロフィール | `findById`、`findBy<キー>`。1 件だけの集約は `find` | `save` | 必要になったら `remove` |

- **イベントソーシング**：イベントストアの行は更新も削除もしないので、作成、変更、削除はすべて `append` でイベントを書き足します。記事を削除しても、`PostDeleted` が 1 つ増えるだけです。`append` には、読んだときのバージョンを渡します（「イベントストア」の節を参照）。`save` という名前にしないのは、上書きではなく書き足すことと、楽観ロックを効かせることが、名前から読み取れなくなるためです
- **通常のテーブル**：行が集約の今の状態そのものです。`save` は、行がなければ追加し、あれば集約の全体で上書きします。集約を引くキーごとに `findBy<キー>` を作ります（例：管理者の `findByLoginId`）。削除は、必要な集約にだけ `remove` を作ります。プロフィールの `save` は、読んだときのバージョンも受け取り、違えば上書きしません（`save(profile, expectedVersion)`）
- 管理者の `addIfLoginIdIsUnused` は、最初の管理者を作るための例外的なメソッドです。同じログイン ID があればエラーにせず何もしないという振る舞いを、名前で示しています。管理者の情報を変更する機能を作るときに `save` を足し、そのときにこのメソッドを残すかを見直します
- プロジェクションがリードモデルを書き換える処理は、リポジトリではありません。application の `<集約>/projection` に置くインターフェースとして作ります。リードモデルは作り直せる使い捨てのデータなので、集約のリポジトリと同じ規則は当てはめません

### コントローラーの分け方

同じ集約でも、公開用と管理用でコントローラーを分けます（例：`PublicPostController` と `AdminPostController`、`PublicProfileController` と `AdminProfileController`）。

- **使う人と認証が違う**：公開用は誰でも、管理用はログインした管理者だけが使います。認証は、`SecurityConfiguration` が「`/api/admin/**` はログインが必要」とパスで決めています。管理用のコントローラーはクラス全体を `/api/admin/` の下に置くので、管理用の API を、うっかり認証のないパスに作ることを防げます
- **返す内容が違う**：公開用は、下書きを見せず、ID とバージョンも返しません。読み取りのユースケースも分けています（`ListPublishedPosts` と `ListAdminPosts`）
- **名前で役割を示す**：公開用は `Public`、管理用は `Admin` で名前を始めます。名前とパスが食い違わないことを、アーキテクチャテストで確かめます

### 依存のルール

- **domain は他のレイヤーに依存しません。** Spring や jOOQ のクラスも使いません。リポジトリはインターフェースだけを domain に置き、infrastructure で実装します
- **presentation と application では、プリミティブな型を使います。** ドメインの型を外に出しません。presentation はリクエストを application の Input に変換し、application が Input をドメインの値オブジェクトに変換します
- **入力の形式は presentation で検証します。** 必須の項目が欠けていないかといった検証は、DTO で Bean Validation（`@NotNull` など）を使って行います。Java には Kotlin のような非 null 型がないためです
- **値の制約は domain で検証します。** 文字数の上限などは、値オブジェクトが生成時（record のコンパクトコンストラクタなど）に検証します
- **domain の例外は、違反の内容を持ちます。** 値の制約の違反は `InvalidValueException`（どの値か）、記事の状態に合わない操作は `PostRuleViolationException`（理由）で表します。プログラムの誤りを表す検査（例：復元するイベントの順序）は、`IllegalArgumentException` のままにし、500 になります。API の応答への変換は「エラー」の節を参照してください
- **状態はイベントでだけ変わります。** 集約の振る舞いが返したイベントを追記し、そのイベントを適用して次の状態を作ります

### アーキテクチャテスト

依存のルールとコードの書き方のルールは、ArchUnit のテスト（`ArchitectureTest`）で確かめます。違反すると、`./gradlew test` が失敗します。

| ルール | 内容 |
|---|---|
| `@NullMarked` の付け忘れ | jOOQ の生成コードを除くすべてのパッケージに、`@NullMarked` が付いている |
| domain の独立 | domain は、ほかのレイヤー、jOOQ の生成コード、Spring、jOOQ、Bean Validation、Lombok に依存しない |
| レイヤーの依存の向き | presentation は application だけを使う。application は presentation と infrastructure から、domain は application と infrastructure から使われる。presentation と infrastructure は、どのレイヤーからも使われない |
| ユースケースどうしの独立 | `application.<集約>.<command か query か projection>.<ユースケース>` のパッケージは、互いに依存しない |
| ユースケースの置き場所 | application の `@Service` は、`command`、`query`、`projection` のどれかの下のユースケースのディレクトリに置く |
| ユースケースの形 | ユースケースの公開メソッドは `execute` だけ |
| コントローラーの名前とパス | `@RestController` のうち、名前が `Admin` で始まるものは、すべての API を `/api/admin/` の下に置く。名前が `Public` で始まるものは、`/api/admin/` の下に API を置かない。管理用の API を、認証のないパスに作ってしまう事故を防ぐ |
| 記事の query の読み先 | `application.post.query` は `PostRepository` を使わない。記事の query は、リードモデルだけを読む |
| jOOQ の生成コードの範囲 | jOOQ の生成コードを使えるのは、infrastructure だけ |
| domain の参照透過 | domain は、`java.time` の `now`、`System.currentTimeMillis`、`System.nanoTime`、`UUID.randomUUID` を呼ばず、`Clock` と乱数のクラスを使わない |

- infrastructure が application を使えるのは、起動時に最初の管理者を作る処理と、プロジェクションを起動する処理が、application のユースケースを呼ぶためです
- Lombok の注釈の多くはクラスファイルに残らないので、ArchUnit では検出できません。Lombok の規則は、`lombok.config` と `DomainSourceTest` で守らせます（「Lombok」の節を参照）

### 型の変換

リクエストは、レイヤーを 1 つ進むごとに、そのレイヤーの型に変換します。

```mermaid
flowchart LR
  J["JSON"] --> R["Request<br/>（presentation の DTO）"]
  R --> IN["Input<br/>（application、プリミティブな型）"]
  IN --> C["値オブジェクト<br/>（domain）"]
  C --> AG["集約の振る舞い"]
  AG --> E["ドメインイベント"]
```

## イベントソーシング

記事の集約は、「今の状態」を保存しません。集約に起きた出来事（ドメインイベント）を、起きた順にイベントストアへ追記していきます。集約の状態は、イベントを古い順にすべて適用して復元します。

### 集約の書き方

集約はイミュータブルです。振る舞いは集約自身を書き換えず、発生したイベントを返します。

- **振る舞い**（例：`publish()`）：不変条件を検証し、発生したドメインイベントのリストを返します。すでにその状態になっているときは、空のリストを返します
- **作成**（例：`Post.draft()`）：まだ集約がないので、static メソッドが最初のイベント（`PostDrafted`）を返します。ID と現在時刻は引数で受け取ります
- **`apply(event)`**：イベントの内容を反映した、新しい集約を返します。バージョンは 1 増えます。業務の規則は検証しません。イベントは過去に起きた事実なので、必ず適用できる必要があります
- **復元**（`reconstitute`）：最初のイベントから集約を作り、残りのイベントを古い順に適用します。最初のイベントが作成のイベントでなければ、復元できません
- 集約は、自分のバージョン（適用したイベントの数）を持ちます。リポジトリは、このバージョンを楽観ロックの期待値に使います

### コマンドの流れ

```mermaid
sequenceDiagram
  participant C as Controller<br/>（presentation）
  participant S as CommandService<br/>（application）
  participant R as Repository<br/>（infrastructure）
  participant ES as イベントストア<br/>（homepage_command）
  participant A as 集約<br/>（domain）

  C->>S: 実行(Input)
  S->>R: findById(id)
  R->>ES: 集約の ID でイベントを古い順に読む
  ES-->>R: イベントの一覧
  R->>A: イベントを古い順に適用して復元
  R-->>S: 集約（version = n）
  S->>A: 振る舞いを呼ぶ
  A-->>S: 発生したイベント
  S->>R: append(id, n, イベント)
  R->>ES: イベントを追記（期待するバージョン = n）
  S-->>C: Output
```

### イベントストア

イベントは `homepage_command.events` テーブルに保存します。

| 列 | 型 | 内容 |
|---|---|---|
| `position` | `BIGINT`（identity） | イベントストア全体での通し番号。プロジェクションがどこまで読んだかの目印に使う |
| `aggregate_type` | `VARCHAR` | 集約の種類 |
| `aggregate_id` | `UUID` | 集約の ID |
| `version` | `INTEGER` | 集約の中での通し番号（1, 2, 3, ...） |
| `event_type` | `VARCHAR` | イベントの種類の名前 |
| `event_version` | `INTEGER` | イベントの形の版（形を変えたときに増やす） |
| `payload` | `JSONB` | イベントの中身 |
| `occurred_at` | `TIMESTAMPTZ` | イベントが起きた時刻 |

- **追記だけ**：イベントの行は更新も削除もしません。過去の事実を書き換えないためです。DB のトリガーで、`UPDATE`、`DELETE`、`TRUNCATE` を拒否します
- **追記の直列化**：追記するトランザクションは、最初に `pg_advisory_xact_lock` でロックを取ります。identity の採番順とコミットの順は一致しないので、ロックがないと、プロジェクションが後からコミットされたイベントを読み飛ばします。ロックを取ると、コミットの順が `position` の順と一致します。書き込むのは管理者 1 人なので、直列化しても性能は問題になりません
- **追記の手順**：`PostRepository.append(id, 期待するバージョン, イベント)` は、1 つのトランザクションの中で次の順に処理します
  1. advisory lock を取る
  2. 集約の今のバージョンが、期待するバージョンと一致するかを確かめる
  3. slug を登録する
  4. イベントを、バージョンを 1 ずつ増やしながら書き込む
- **トランザクションの強制**：`append` は `@Transactional(propagation = MANDATORY)` です。トランザクションの外で呼ぶと例外になります。advisory lock は、トランザクションの外ではすぐに外れてしまうためです。トランザクションは、application のコマンドが始めます
- **楽観ロック**：期待するバージョンと今のバージョンが違えば、`VersionConflictException` を投げ、412 の `VERSION_CONFLICT` を返します。ロックの中で確かめるので、確かめてから書くまでの間に、ほかの書き込みは割り込めません。`(aggregate_id, version)` の一意制約は、確認をすり抜けたときの最後の安全策として残します
- **イベントの種類の名前**：Java のクラス名をそのまま使わず、変わらない名前（例：`PostPublished`）を付けます。クラス名を変えても、過去のイベントを読めるようにするためです
- **イベントの形を変えるとき**：過去のイベントは書き換えず、`event_version` を上げます。読み込むときに、古い版を新しい版に変換（アップキャスト）します
- **シリアライズ**：payload は Jackson 3 で JSON にします。domain のイベントをそのまま JSON にはせず、infrastructure の payload 専用の record（プリミティブな項目だけを持つ）に変換してから JSON にします。domain のクラスを変えても、保存した JSON の形が変わらないようにするためです
- **payload に入れないもの**：集約の ID と発生時刻は、`aggregate_id` と `occurred_at` の列に入れるので、payload には入れません。そのため、payload に日時は現れません。状態だけが変わるイベントの payload は `{}` です
- **JSON の読み込み**：イベント専用の `JsonMapper` を使います。Web の API 用の設定を変えても、イベントの形が変わらないようにするためです。項目が足りない JSON、null の項目がある JSON、知らない項目を含む JSON は、読み込みのときにエラーにします。値オブジェクトのコンストラクタも検査するので、DB の中の不正なデータは、読み込みの時点で止まります
- **スナップショット**：最初は使いません。1 つの集約のイベントが多くなり、復元が遅くなったら検討します

## コマンドとクエリの分離（CQRS）

書き込みと読み取りで、モデルとテーブルを分けています。書き込みは集約を通してイベントストアに追記します。読み取りは、画面に合わせた形のリードモデルを使います。リードモデルは、プロジェクションがイベントから作ります。

```mermaid
flowchart LR
  subgraph cmd["コマンド側"]
    CS["application/*/command"] --> AG["domain<br/>集約"]
    AG --> ESR["infrastructure/command<br/>イベントストア"]
    ESR --> CDB[("homepage_command")]
  end

  subgraph qry["クエリ側"]
    PJ["application/*/projection"] --> QR["infrastructure/query"]
    QR --> QDB[("homepage_query")]
    QS["application/*/query"] --> QR
  end

  CDB -- イベント --> PJ
```

- リードモデルは `homepage_query` スキーマに置きます。記事のクエリは、集約を組み立てずにリードモデルを直接読みます
- リードモデルは、イベントから何度でも作り直せる「使い捨て」のデータです。形を変えたいときは、新しいテーブルとチェックポイントを足し、イベントを最初から適用し直します（「リードモデルの作り直し」）
- プロフィールと管理者アカウントは通常のテーブルなので、この流れを通りません

### プロジェクションの実行

プロジェクションは、コマンドとは別のトランザクションで、非同期に実行します。

- **読む順序**：イベントストアを `position` の順に読みます。どこまで処理したかは、`homepage_query.projection_checkpoints` テーブルにプロジェクションごとに記録します
- **トランザクション**：リードモデルの更新とチェックポイントの更新は、同じトランザクションで行います。途中で落ちても、再実行すると同じ状態になります
- **起動のきっかけ**：コマンドがコミットした直後に、同じプロセスのプロジェクションを起こします。取りこぼしに備えて、定期的なポーリングも行います
- **失敗したとき**：イベントを処理できなかったら、そのプロジェクションを止めてログを出します。イベントを飛ばすと、リードモデルが気づかないうちに壊れるためです。止めたことはチェックポイントの行の `failed_at` と `failure` に記録するので、どの backend でも止まります。DB に接続できないといった一時的な失敗では止めず、次の機会に再開します
- **実行する数**：backend を複数動かしても、1 つのプロジェクションを同時に処理するのは 1 つの backend だけです。処理のトランザクションの最初に、チェックポイントの行を `SELECT ... FOR UPDATE SKIP LOCKED` で取ります。行を取れなかった backend は、何もせずに次の機会を待ちます。ロックはトランザクションの終わりに外れるので、backend が落ちても残りません
- **一度に処理する数**：1 つのトランザクションで処理するイベントは 100 件までです。残りがあれば、続けて次のトランザクションで処理します
- **新しいイベントがないとき**：チェックポイントの行をロックする前に、新しいイベントがあるかをロックせずに確かめます。なければ、ロックを取らずに終わります。行のロックは WAL への書き込みとコミットの書き出しを伴うので、何もないポーリングのたびにストレージ（ラズパイの SD カードなど）へ書き込むことになるためです。読み取りだけのトランザクションは WAL に書き込みません
- **ポーリングの間隔**：`homepage.projection.polling-interval`（既定は 30 秒）で決めます。保存した直後の反映はコミット直後の起動が担うので、ポーリングは取りこぼしを拾うための保険です。間隔を延ばしても、画面に反映される速さは変わりません。`homepage.projection.auto-run` を `false` にすると、コミット直後の起動もポーリングも行いません。テストで、プロジェクションを手で実行するときに使います
- **保存した直後の表示**：プロジェクションは非同期なので、保存した直後はリードモデルがまだ古いことがあります。コマンドは、追記したイベントの `position` を返します。管理画面用のクエリは、その `position` を受け取り、リードモデルが追いつくまで最大 1 秒待ってから返します。追いついたかどうかは DB のチェックポイントで判断するので、コマンドとクエリが別の backend に届いても動きます。待っている間は DB の接続を持ち続けないよう、管理画面用のクエリはトランザクションを張りません。応答と画面の動きは「保存した直後の管理画面の表示」を参照してください

### 記事のリードモデル

`homepage_query.posts_v2` に、削除されていない記事を 1 行ずつ持ちます。公開用と管理用のクエリは、同じテーブルを読みます。

| 列 | 型 | 内容 |
|---|---|---|
| `id` | `UUID` | 記事の ID |
| `version` | `INTEGER` | 最後に適用したイベントの、集約の中での通し番号 |
| `status` | `VARCHAR` | `DRAFT`、`PUBLISHED`、`UNPUBLISHED` のどれか |
| `slug`、`title`、`body` | `VARCHAR`、`TEXT` | 記事の内容 |
| `tags` | `TEXT[]` | タグ。付けた順に並ぶ。GIN インデックスで、`tags @> ARRAY[?]` の絞り込みを速くする |
| `created_at` | `TIMESTAMPTZ` | 下書きを作った日時 |
| `updated_at` | `TIMESTAMPTZ` | 内容を最後に変えた日時。公開や非公開では変わらない |
| `first_published_at` | `TIMESTAMPTZ` | 最初に公開した日時。公開を取り消して公開し直しても変わらない |

- **イベントとの対応**：`PostDrafted` で行を作り、`PostEdited` で内容を書き換え、`PostPublished` と `PostUnpublished` で状態を変え、`PostDeleted` で行を消します
- **食い違いの検出**：行を書き換えるときは、`version` が 1 つ前のイベントの番号と一致する行だけを対象にします。対象の行がなければ例外にして、プロジェクションを止めます。イベントの取りこぼしや、リードモデルの手での変更に気づくためです
- **タグを配列で持つ理由**：タグは 1 記事に 5 個までで、読み方は「タグで絞る」と「記事と一緒に表示する」だけです。別のテーブルに分けるより、書き込みも読み取りも単純になります。タグごとの件数が必要になったら、作り直します

### 止めたプロジェクションの再開

backend が起動したときに、`failed_at` と `failure` を `NULL` に戻して再開します。DB を手で変更する必要はありません。

- プロジェクションが止まる原因（プロジェクションのバグ、読めないイベント）は、同じイベントを何度処理しても同じ結果になります。時間がたっても直らないので、直すにはコードを直してデプロイします。デプロイで backend が起動するので、そこが再開に適したタイミングです
- 直っていないまま再開しても、同じイベントでまた失敗し、ロールバックして止まるだけです。リードモデルは壊れません
- 管理画面から再開する API は作りません。外から呼べる操作を増やさないためです
- 止まったことに気づく手段は、今はエラーのログだけです
- `failure` に例外のメッセージを入れないのは、メッセージに記事の内容や SQL の値が混ざることがあるためです。詳しい内容はログで見ます

### リードモデルの作り直し

リードモデルの形を変えるときは、テーブルに版の番号を付けて、新しい版を横に作ります。版は記事の集約の `version`（イベントの通し番号）とは別のものです。いまは 2 つ目の版（`posts_v2`）です。最初の版（`posts`）と列は同じで、この仕組みを試すために作り直しました。最初の版は、すべての backend が `posts_v2` を使うようになった次のデプロイで消しました（V10）。

| もの | 中身 |
|---|---|
| テーブル | 版ごとに分ける（`posts`、`posts_v2`） |
| チェックポイント | 版ごとに行を分ける（`name` が `posts`、`posts_v2`） |
| 作り終えた記録 | チェックポイントの行の `built_at`。最後まで一度作り終えた日時 |

1 台ずつの入れ替えでは、次のように進みます。

1. マイグレーションで、新しいテーブルと、位置 0 のチェックポイントの行を足します（V9）
2. 新しい backend は新しいテーブルにイベントを最初から適用します。作り終えるまでは health が `OUT_OF_SERVICE` なので、Traefik はリクエストを送りません。その間は古い backend が、古いテーブルを読み書きして、リクエストを受け続けます
3. 新しいイベントが残っていないところまで適用したら、`built_at` を書きます。health が `UP` になり、`scripts/rolling-update.sh` が次の台の入れ替えに進みます
4. 古い backend がいなくなると、古いテーブルは更新されなくなります。次のデプロイのマイグレーションで、古いテーブルとチェックポイントの行を消します

- **作りかけのリードモデルを読ませないため**：新しい backend が作りかけのテーブルを読むと、読者には記事が欠けて見えます。管理画面では、反映を待っても追いつかず `READ_MODEL_LAGGING` になります
- **作り終えた記録を DB に持つ理由**：backend のメモリーだけで覚えると、起動し直すたびに「準備中」から始まります。そのときプロジェクションが止まっていると、追いつけないので `UP` になれません。2 台とも同じ状態になり、サイト全体が止まります。DB に持てば、一度作り終えたあとは、起動し直してもすぐに `UP` になります
- **作り終えた記録は処理のトランザクションの外で書きます**：100 件ずつの処理を最後まで続けたあとに、別のトランザクションで「止まっていない」と「新しいイベントがない」を確かめてから書きます（`MarkPostReadModelBuilt`）。書く前に落ちても、次に起動したときに同じ確認をして書くだけです。書き込みは `built_at` が空の行だけを対象にするので、2 台が同時に書いても、最初の日時が残ります
- **一度 `UP` になったら、`OUT_OF_SERVICE` に戻しません**：作り終えたあとにプロジェクションが止まっても、リードモデルは少し古いだけで、読者には表示できます。「準備中」に戻すと、2 台とも外れてサイト全体が止まります。止まったことは、管理画面の `READ_MODEL_HALTED` とエラーのログで分かります。health は一度 `UP` になったら、DB に問い合わせずに `UP` を返します
- **作り終えるまでの時間の上限**：Docker のヘルスチェックは最初の 180 秒のあと、30 秒ごとに 3 回失敗すると unhealthy にします。おおよそ 4 分で作り終えないと、`scripts/rolling-update.sh` は失敗し、前のイメージに戻します。記事が数百件なら数秒で終わります
- **入れ替えに失敗したら、自動で前のイメージに戻ります**：`scripts/rolling-update.sh` が、入れ替えた台を前のイメージで作り直します（`traefik/README.md` の「失敗したら自動で前のイメージに戻す」）。このとき `docker compose up -d --build` を実行すると、2 台とも新しいイメージで作り直され、2 台とも「準備中」になってサイトが止まります。原因を直してから、`scripts/rolling-update.sh` をもう一度実行します
- **古いテーブルを同じデプロイで消さない理由**：入れ替えの途中は、古い backend が古いテーブルを使い続けます。同じマイグレーションで消すと、古い backend が失敗し、リクエストを受ける台がなくなります

次に版を上げるときの手順です。

1. マイグレーションで `posts_v3` のテーブルを作り、チェックポイントに `('posts_v3', 0)` の行を足す
2. `JooqPostProjectionCheckpoint` の `NAME` と、jOOQ のクラス（`POSTS_V2`、`PostsV2Record`）を新しい版に変える。テストも同じ名前に変える
3. `scripts/rolling-update.sh` で入れ替える。版を上げたときは、`docker compose up -d --build` で 2 台を同時に作り直さない（2 台とも「準備中」になる）
4. 次のデプロイで、古いテーブルとチェックポイントの行を消すマイグレーションを出す

## jOOQ のコード生成

jOOQ のクラスは、ビルドのたびに `migration/sql` の SQL から生成します（DDLDatabase）。DB は不要です。

- 生成先は `build/generated-src/jooq/main`、パッケージは `yoneyama.dev.homepage.jooq` です。Git では管理していません
- Docker のビルドでも生成するので、`backend/Dockerfile` は `migration/sql` をイメージにコピーしています
- jOOQ のコード生成の版は、Spring Boot が管理する jOOQ の版に合わせて、`build.gradle.kts` に `3.21.9` と書いています。Spring Boot を上げるときは、合わせて確認します

DDLDatabase は内部で H2 を使うので、マイグレーションの SQL には次の制約があります。

- 主キーや一意制約を付ける文字列の列は、`TEXT` ではなく `VARCHAR` にします。H2 は `TEXT` を CLOB として扱い、インデックスを作れません
- `JSONB` の列は、`JSONB` ではなく `JSON` の型で生成されます。forcedType で `JSONB` を指定します
- `XID8` 型は使えません。H2 がこの型を知らないためです
- H2 が読めない SQL（PL/pgSQL の関数やトリガー、配列の列の GIN インデックスなど）は、`-- [jooq ignore start]` と `-- [jooq ignore stop]` で囲みます。コード生成のときだけ読み飛ばされます

## 未決事項

- **画像の保存先**：画像を扱うときに決めます
- **リードモデルの自動の作り直し**：コードにプロジェクションの版の番号を持たせ、起動時に DB の記録と違えば作り直す仕組みです。リードモデルの列を変えたくなったときに作ります。それまでは、作り直しの SQL を手で流します
- **プロジェクションが止まったことの通知**：今はエラーのログだけです
