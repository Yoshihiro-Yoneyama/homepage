# backend の API

backend の API と、失敗したときの応答、認証の流れです。起動とテストは [README](../README.md)、設計は [design.md](design.md) にあります。

## API

| メソッド | パス | 認証 | 内容 | 成功 |
|---|---|---|---|---|
| POST | `/api/login` | 不要 | 管理者のログイン。セッションを作り、CSRF トークン `{ headerName, token }` を返す | 200 |
| POST | `/api/logout` | 必要 | ログアウト（セッションを破棄） | 204 |
| GET | `/api/admin/session` | 必要 | ログイン中かを確認し、CSRF トークン `{ headerName, token }` を返す。管理画面を読み込み直したときに使う | 200 |
| POST | `/api/admin/posts` | 必要 | 記事を下書きとして作る。本文は `{ slug, title, body, tags }` | 201 |
| PUT | `/api/admin/posts/{id}` | 必要 | 記事を編集する。`If-Match` が必要。本文は `{ slug, title, body, tags }` | 200 |
| POST | `/api/admin/posts/{id}/publish` | 必要 | 記事を公開する。`If-Match` が必要。本文はなし | 200 |
| POST | `/api/admin/posts/{id}/unpublish` | 必要 | 記事を非公開にする。`If-Match` が必要。本文はなし | 200 |
| DELETE | `/api/admin/posts/{id}` | 必要 | 記事を削除する。`If-Match` が必要 | 200 |
| GET | `/api/admin/posts?cursor={cursor}&minPosition={position}` | 必要 | 削除していないすべての記事の一覧。状態を含み、更新日時の新しい順 | 200 |
| GET | `/api/admin/posts/{id}?minPosition={position}` | 必要 | 編集画面用の記事 1 件。本文とバージョンを含む。バージョンを `ETag` でも返す | 200 |
| GET | `/api/admin/read-models/posts?minPosition={position}` | 必要 | 記事のリードモデルの状態だけを、待たずに返す | 200 |
| GET | `/api/posts?cursor={cursor}&tag={tag}` | 不要 | 公開中の記事の一覧。最初に公開した日時の新しい順。`tag` で絞り込める（大文字と小文字は区別しない） | 200 |
| GET | `/api/posts/{slug}` | 不要 | 公開中の記事 1 件。本文を含む | 200 |
| GET | `/api/shelf?number={number}&tag={tag}` | 不要 | 公開中の記事を 24 冊ずつの棚に分けた、棚 1 つ。`number` がなければいちばん新しい棚。`tag` で絞り込める（大文字と小文字は区別しない） | 200 |
| GET | `/api/profile` | 不要 | プロフィール。まだ登録していなければ 404 | 200 |
| GET | `/api/admin/profile` | 必要 | 編集画面用のプロフィール。`{ version, profile }`。バージョンを `ETag` でも返す | 200 |
| PUT | `/api/admin/profile` | 必要 | プロフィールの登録と更新。初めては `If-None-Match: *`、更新は `If-Match` が必要。本文は `{ name, bio, links, career }` | 200 |
| GET | `/api/publisher` | 不要 | 運営者情報。まだ登録していなければ 404 | 200 |
| GET | `/api/admin/publisher` | 必要 | 編集画面用の運営者情報。`{ version, publisher }`。バージョンを `ETag` でも返す | 200 |
| PUT | `/api/admin/publisher` | 必要 | 運営者情報の登録と更新。初めては `If-None-Match: *`、更新は `If-Match` が必要。本文は `{ name, address, phone, email, siren, vatNumber }`。住所か TVA 番号がなければ、`address` か `vatNumber` を `null` にする | 200 |
| POST | `/api/admin/images` | 必要 | 画像を保存する。`multipart/form-data` の `file` に JPEG か PNG を 10MB まで。`{ url, width, height }` と、`Location` で公開する URL（`/images/{hash}.{jpg|png}`）を返す | 201 |

- API のパスは `/api` で始めます。管理用の API は `/api/admin` の下に置き、まとめて認証で守ります
- 記事のコマンドは、成功すると `{ id, version, position }` を返します。`version` は操作したあとの記事のバージョン、`position` は追記したイベントのイベントストアでの通し番号です。追記するイベントがなかったとき（公開中の記事をもう一度公開したときなど）は、`position` は 0 です
- 記事を作ると、201 と `Location` ヘッダーで記事の URL（`/api/admin/posts/{id}`）を返します。`Location` は記事の場所だけを示し、`minPosition` を含みません。作った直後に読むときは、応答の `position` を `minPosition` に付けます
- **楽観ロックは、HTTP の条件付きリクエストで行います**：記事やプロフィールを読む API と、変更する API は、今のバージョンを `ETag` ヘッダー（例：`"3"`）で返します。変更する API には、画面が読んだときの `ETag` を `If-Match` ヘッダーで渡します。表示したあとにほかで変更されていれば、412 の `VERSION_CONFLICT` になります。古い画面のまま保存して、新しい内容を黙って上書きするのを防ぐためです。画面は、応答の `ETag` を次の操作の `If-Match` に渡します
- **`If-Match` がなければ 428 の `PRECONDITION_REQUIRED` です**：バージョンを確認せずに上書きする操作を受け付けないためです
- **`If-Match` は、`"1"` 以上の整数の強い ETag だけを受け付けます**：`W/"3"`（弱い ETag）、`*`、複数の ETag、引用符のない値、`"0"` は、400 の `VALIDATION_FAILED`（項目は `If-Match`）です。`"0"` を受け付けると、プロフィールの初めての登録と区別できなくなるためです
- **プロフィールと運営者情報を初めて作るときは `If-None-Match: *` です**：HTTP の「まだ存在しないときだけ作る」という意味です。すでにあれば 412 です。`If-Match` と `If-None-Match` を両方渡すと、400 です
- **バージョンを本文にもヘッダーにも書かない**：リクエストの本文には、バージョンを書きません。両方にあると、どちらを信じるかで迷うためです。応答の本文の `version` は、画面での表示用に残しています
- **バージョンをクエリパラメーターや本文で渡さないので、DELETE も本文が要りません**：DELETE の本文は、プロキシなどで捨てられることがあります
- 状態を変える操作は、`/publish` のように操作ごとのパスにします。パスが、ユースケースとイベントの名前に対応します
- 失敗したときの応答は、[「エラー」](#エラー)の節を参照してください

### API の仕様書（OpenAPI）

API の仕様書を、OpenAPI 3.1 の形で `api/openapi.json`（リポジトリの直下）に置きます。画面は、この仕様書から TypeScript の型を生成して API を呼びます。

- **版**：3.1 です。null になり得ることを、JSON Schema と同じ書き方（`type` に `null` を含める）で表せるためです。3.2 は、使っている springdoc、swagger-core、openapi-typescript が、まだ対応していません
- **生成のしかた**：springdoc が、controller と、リクエストとレスポンスの record から生成します。`./gradlew updateOpenApi` で書き出します
- **ずれの検出**：`OpenApiSpecTests` が、今のコードから生成した仕様書と、コミット済みの `api/openapi.json` を比べます。違えばテストが失敗します。API を変えたら、`./gradlew updateOpenApi` を実行して、仕様書も一緒にコミットします。仕様書の差分で、API の変化を確認できます
- **必須と null**：レスポンスの項目は、JSON に必ず出るので、すべて必須です。`@Nullable` の項目だけ、型に `null` を追加します（例：`"type": ["string", "null"]`）。リクエストの項目も、すべて必須として書きます。`@Nullable` で `@NotNull` のない項目（経歴の終わりの年月）だけが、`null` を送れます。生成される TypeScript の型は、`end: string | null` のような形になります
- **エラー**：すべての API の `default` の応答に、Problem Details（`application/problem+json`）の `Problem` を書きます。`code` には `ApiError` の一覧を、`errors` には項目ごとのエラーを書きます
- **認証**：管理用の API（`/api/admin/**` と `/api/logout`）には、セッションの Cookie（`SESSION`）を書きます。GET 以外には、CSRF のヘッダー（`X-CSRF-TOKEN`）も書きます。ログアウトは Spring Security が受け付けるので、springdoc は見つけられません。仕様書には手で追加しています
- **本番では公開しません**：`/v3/api-docs` は、`springdoc.api-docs.enabled` を `false` にして無効にしています。テストのときだけ有効にします。Swagger UI は入れていません。API の一覧を外に見せて、攻撃の手がかりを与えないためです。`ApiDocsExposureTests` が、本番の設定で 404 になることを確認します
- **リポジトリを公開しても問題ありません**：仕様書に書かれているのは、ソースコードから分かることと同じです。秘密の値や個人情報は入りません

### 記事の参照

- **ページ分け（カーソル方式）**：一覧は 1 回に 20 件です。件数は API から変えられません。応答は `{ posts, nextCursor }` です。続きがあれば、`nextCursor` を次のリクエストの `cursor` に渡します。最後なら `nextCursor` は `null` です。全体の件数は数えません。画面は「もっと見る」で続きを読みます。何ページ目かに飛ぶことはできません
- **カーソルの内容**：最後に返した記事の並び順の値です。公開用は「最初に公開した日時と slug」、管理用は「更新日時と ID」を、Base64URL にしたものです。続きは「その記事より後」を `(日時, slug または ID) < (?, ?)` の形で探します（キーセット方式）。何件目からでも速く、読んでいる途中に記事が公開されたり更新されたりしても、重複も抜けも起きません。ページ番号（オフセット）方式では、途中で記事が増えると、前のページの記事がもう一度出てしまいます
- **公開用のカーソルに ID を入れない理由**：カーソルは Base64 なので、誰でも内容を読めます。記事の ID は UUID v7 で、作った日時が読み取れます。公開用の API は ID を返さないので、日時が同じ記事の並びは、公開しても問題ない slug で決めます
- **カーソルは署名しません**：カーソルは「どこから読むか」を示すだけです。書き換えられても、公開用で見えるのは公開中の記事だけです。形式が正しくなければ、400 の `VALIDATION_FAILED`（項目は `cursor`）です
- **インデックス**：並び順に合わせたインデックスを、マイグレーション（V7）で作ります。公開用は公開中の記事だけを対象にする部分インデックスです
- **公開用の一覧に本文は含めません**：一覧で返すのは slug、タイトル、タグ、最初に公開した日時、更新日時です
- **公開していない記事は見せません**：下書き、非公開、削除済みの記事は、公開用の API ではどれも `POST_NOT_FOUND` です。存在するかどうかも外から分からないようにするためです。ID とバージョンも返しません
- **本文は Markdown のまま返します**：HTML に変えるのは画面です。そのとき、HTML をサニタイズして、本文に書かれたスクリプトが動かないようにします（XSS 対策）
- **公開用の参照は、ブラウザには毎回確認させ、共有キャッシュには 1 分だけ使わせます**：`GET /api/posts`、`GET /api/posts/{slug}`、`GET /api/shelf`、`GET /api/profile`、`GET /api/publisher` は、`Cache-Control: max-age=0, public, s-maxage=60` を返します。ブラウザは使うたびにサーバーに確認するので、非公開にした記事が読者の画面に残りません。Cloudflare のような共有キャッシュは、同じ応答を 1 分間使い回せます。そのため、公開したあとは、公開や編集が読者に見えるまでに最大で 1 分ほどかかります（リードモデルへの反映とは別の遅れです）
- **同じ内容なら 304 を返します**：公開用の参照は本文のハッシュから `ETag` を作ります（`ShallowEtagHeaderFilter`）。ブラウザが `If-None-Match` で同じ値を送れば、本文を返さずに 304 にします。管理用の API の `ETag`（バージョン）とは別の仕組みで、管理用の API には付けません
- **失敗した応答と管理用の API は、キャッシュさせません**：404 などの応答と、`/api/admin` の応答は、Spring Security の既定の `Cache-Control: no-cache, no-store, max-age=0, must-revalidate` のままです

### 棚の参照

書庫の本棚とホームの平面図に出す本を、`GET /api/shelf` が棚 1 つ分ずつ返します。

```json
{ "number": 2, "count": 2, "books": [{ "slug": "...", "title": "...", "tags": ["java"], "firstPublishedAt": "...", "length": 1200 }], "tags": ["java", "infra"] }
```

- **棚は 24 冊ずつで、番号は古いほうから数えます**：最初に公開した日時の古い順に並べ、1 冊目から 24 冊目までが棚 1 です。記事が増えても、埋まった棚の本は変わりません。そのため、棚の番号を画面の URL に使えます
- **カーソルではなく番号で読みます**：記事の一覧は新しい順なので、番号で読むと、記事が増えるたびに中身がずれます。棚は古い順なので、増えた記事は最後に付くだけで、ずれません。番号なら、前の棚と次の棚のどちらにも移れます
- **`number` がなければ、いちばん新しい棚を返します**：`count` は棚の数です。本が 1 冊もなくても、空の棚が 1 つあるものとして 1 を返します。`count` より大きい番号には、`books` を空にして返します。404 にしないのは、画面が「この棚はまだありません」と案内するのに、棚の数も要るためです。1 より小さい番号は 400 の `VALIDATION_FAILED`（項目は `number`）です
- **非公開や削除で本が抜けたら、後ろの本を詰めます**：抜けた場所を空けておくと、公開していない記事があることが外から分かるためです。公開し直した記事は、最初に公開した日時の順で元の場所に戻ります
- **`tag` で絞ると、そのタグの本だけで棚を組みます**：`number` と `count` も、絞ったあとの数です
- **`tags` は、公開中のすべての記事のタグです**：記事の多い順、同じ数なら小文字にそろえた名前の順です。絞り込みにも番号にも左右されないので、どの棚を見ていても同じ選択肢を出せます
- **大文字と小文字だけが違うタグは、`tags` で 1 つにまとめます**：ある記事は `AI`、別の記事は `ai` と書いていても、選択肢は 1 つです。書き方は、最初に公開した日時がいちばん新しい記事のものを使います。読むたびに書き方が入れ替わらないようにするためです。記事と本の `tags` は、それぞれの記事に書いたとおりに返します
- **`length` は、本文の Markdown の文字数です**：背表紙の厚みに使います。本文そのものは返しません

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

```mermaid
sequenceDiagram
  participant W as 管理画面
  participant C as コマンド（保存、公開など）
  participant P as プロジェクション
  participant Q as 管理用の参照

  W->>C: 保存する
  C-->>W: position（例：42）
  C-)P: コミットの直後に起こす（非同期）
  W->>Q: GET /api/admin/posts?minPosition=42
  alt 1 秒以内に追いつく（ふだん）
    Q-->>W: 最新のデータと CAUGHT_UP
  else 1 秒で追いつかない
    Q-->>W: いまのデータと LAGGING
    loop 定期的に
      W->>Q: GET /api/admin/read-models/posts?minPosition=42
    end
    Q-->>W: CAUGHT_UP（画面は、読み込み直すボタンを出す）
  else プロジェクションが止まっている
    Q-->>W: すぐに HALTED
  end
```

- 画面は、コマンドが返した `position` を、次の参照の `minPosition` に渡します。参照は、反映されるまで最大 1 秒待ってから返します。普段は待たずに `CAUGHT_UP` になります
- 1 秒で追いつかなければ、エラーにせず、今あるデータを `LAGGING` と一緒に返します。画面は `GET /api/admin/read-models/posts?minPosition=...` を定期的に呼び、`CAUGHT_UP` になるのを待ちます
- 止まっていれば、待たずに `HALTED` を返します
- それぞれの状態で画面に出す表示と、確認する間隔は、[frontend/README.md](../../frontend/README.md) の「管理画面」にあります
- 古いデータのまま編集して保存しても、`If-Match` のバージョンが合わないので `VERSION_CONFLICT` になります。新しい内容を黙って上書きすることはありません
- 1 件の参照で記事が見つからないとき、追いついていなければ `READ_MODEL_LAGGING` か `READ_MODEL_HALTED`（503）を返します。作ったばかりでまだ反映されていないだけかもしれないためです。追いついているのに見つからなければ `POST_NOT_FOUND` です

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
| 404 | `PUBLISHER_NOT_FOUND` | 運営者情報をまだ登録していない |
| 405 | `METHOD_NOT_ALLOWED` | 許可していない HTTP メソッド |
| 409 | `POST_SLUG_DUPLICATED` | ほかの記事が使っている slug |
| 409 | `POST_SLUG_LOCKED` | 公開したことのある記事の slug を変えようとした |
| 409 | `POST_NOT_PUBLISHED` | 下書きの記事を非公開にしようとした |
| 409 | `POST_DELETED` | 削除した記事を操作しようとした |
| 412 | `VERSION_CONFLICT` | `If-Match` のバージョンが今のバージョンと違う。画面が表示したあとに、ほかで変更された。`If-None-Match: *` で作ろうとしたが、すでにある |
| 413 | `IMAGE_TOO_LARGE` | 画像の画素数が 4,000 万を超える |
| 413 | `UPLOAD_TOO_LARGE` | アップロードしたファイルが 10MB を超える |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | 受け付けない Content-Type |
| 415 | `IMAGE_FORMAT_UNSUPPORTED` | 画像が JPEG でも PNG でもない（ファイルの先頭のバイトで判断する） |
| 422 | `IMAGE_UNREADABLE` | JPEG や PNG の形だが、壊れていて読めない（CMYK の JPEG もここに入る） |
| 428 | `PRECONDITION_REQUIRED` | 変更する API に `If-Match`（プロフィールと運営者情報では `If-Match` か `If-None-Match`）がない |
| 429 | `TOO_MANY_REQUESTS` | `/api/login` を同じ IP アドレスから続けて呼んだ。backend ではなく、手前の Traefik が返す（[traefik/README.md](../../traefik/README.md)） |
| 500 | `INTERNAL_ERROR` | 予期しないエラー。詳細はログにだけ残す |
| 503 | `READ_MODEL_LAGGING` | 管理用の 1 件の参照で、記事がまだリードモデルに反映されていない |
| 503 | `READ_MODEL_HALTED` | 管理用の 1 件の参照で、記事が見つからず、プロジェクションが止まっている |

- CSRF の検査で失敗しても、ログインしていなければ `AUTHENTICATION_REQUIRED` を返します。Spring Security は、ログインを確認する前に CSRF トークンを確認します。セッションの期限が切れると CSRF トークンも消えるので、そのままでは期限切れが 403 になり、画面がログインし直しを促せないためです
- 存在しない記事と、形式の違う ID は、どちらも `POST_NOT_FOUND` にします。外から区別させないためです。公開用の参照の、形式の違う slug も同じです

### エラーの変換の流れ

| 順 | レイヤー | 役割 |
|---|---|---|
| 1 | domain | 違反の内容を持つ例外を投げる。`InvalidValueException` はどの値かを、`PostRuleViolationException` は理由の enum を持つ |
| 2 | application | `UseCaseFailures.classify` が、domain と application の例外を、domain の型を含まない失敗の種類（`UseCaseFailureKind`）に分類する |
| 3 | presentation | `ApiExceptionHandler` が、失敗の種類をステータスとコード（`ApiError`）に変換する。Spring Security の 401 と 403 も、同じ部品で書き出す |

- presentation は domain に依存しないので、domain の例外を直接は見ません。分類を application に置くのはそのためです
- 分類できない例外は、JDK のライブラリが投げた `IllegalArgumentException` も含めて、すべて `INTERNAL_ERROR` にします。内部のメッセージが応答に出ないようにするためです
- 理由の enum と失敗の種類は、`switch` 式で変換します。理由を追加して変換を書き忘れると、コンパイルエラーになります
- 例外のクラスを追加して `UseCaseFailures.classify` に書き忘れると、何も言われずに `INTERNAL_ERROR` になります。例外の種類が閉じていないので、`switch` に `default` が必要になり、コンパイラが検出できないためです。そこで `UseCaseFailuresTest` が、domain と application にあるすべての例外のクラスに、分類の対応があるかを確認します。分類しないことが正しい例外は、テストの `INTENTIONALLY_UNCLASSIFIED` に並べます

## 認証の流れ

認証はセッション（Cookie）で行います。ログインに成功すると、API はセッションを作り、CSRF トークンを返します。以降の状態を変更するリクエストでは、セッション Cookie と CSRF トークンのヘッダーの両方が必要です。

```mermaid
sequenceDiagram
  participant W as web（管理画面）
  participant C as AuthController<br/>（presentation）
  participant M as AuthenticationManager<br/>（DaoAuthenticationProvider）
  participant L as FindAdminCredentials<br/>（application）
  participant R as AdminAccountRepository<br/>（infrastructure）

  W->>C: POST /api/login { loginId, password }
  C->>M: 認証
  M->>L: execute（ログイン ID）
  L->>R: findByLoginId
  R-->>L: AdminAccount
  L-->>M: 管理者の ID とパスワードのハッシュ
  M-->>C: 成功（principal = 管理者の ID）
  C->>C: セッション ID を付け替え、CSRF トークンを再作成する
  C-->>W: 200 { headerName, token }<br/>Set-Cookie: SESSION

  W->>C: POST /api/admin/...<br/>Cookie: SESSION<br/>X-CSRF-TOKEN: token
  Note over C: Spring Security がセッションと CSRF トークンを検証
  C-->>W: コントローラーの結果（未認証なら 401、CSRF トークンが不正なら 403）
```

### ログイン

- `/api/login` だけは CSRF トークンなしで受け付けます
- 認証の失敗は、アカウントが存在しない場合も含めてすべて 401 にします。アカウントの有無を外から区別させないためです。形式が正しくないログイン ID（空白だけ、100 文字を超えるなど）も、400 ではなく 401 にします
- 認証には Spring Security の `DaoAuthenticationProvider` を使います。アカウントが存在しない場合も、ダミーのパスワードでハッシュを計算します。ダミーのハッシュは、最初の管理者のハッシュと同じコスト 12 で作るので、応答時間の差からアカウントの有無はわかりません。コストがずれると、存在しない ID だけが数倍速く返ります（コスト 10 と 12 では、約 0.1 秒と約 0.5 秒）。管理者のハッシュは、下の「最初の管理者」のとおり `-C 12` で作ります
- ログインに成功したら、セッション ID を付け替えます。ログイン前のセッション ID を攻撃者に固定される攻撃（セッション固定攻撃）を防ぐためです
- ログインに成功したら、CSRF トークンも再作成します。ログインし直すと、古いトークンは使えなくなります
- 返す CSRF トークンは、毎回違う値でマスクしたものです。レスポンスの圧縮を使ってトークンを推測する攻撃（BREACH）を防ぐためです
- 未認証のリクエストをセッションに保存する機能（リクエストキャッシュ）は使いません

### セッション

- セッションは、Spring Session JDBC で PostgreSQL に保存します。backend を複数動かしても、どの backend でも同じセッションを読めます。backend を再起動しても、管理者はログアウトされません
- セッションのテーブル（`homepage_auth.spring_session`、`homepage_auth.spring_session_attributes`）は、ほかのテーブルと同じく `migration/sql` のマイグレーションで作ります。Spring Session にテーブルを自動で作らせる設定は使いません。アプリのコードからは使わないので、jOOQ の生成からは外しています
- セッションは、30 分のあいだ操作がなければ期限が切れます（`server.servlet.session.timeout: 30m`）。セッションは再起動しても消えないので、盗まれたときに使われる期間を短くするためです
- 期限の切れたセッションは、Spring Session が定期的に削除します
- セッションの Cookie には、`HttpOnly`、`Secure`、`SameSite=Strict` を付けます。この属性は、設定ファイルではなく、コードの `CookieSerializer` で指定します。Spring Boot は、組み込みサーバーで動くときと、そうでないとき（テストの MOCK 環境や WAR の配備）で、Cookie の設定を読む場所が変わるためです。コードで指定すれば、どの環境でも同じ属性になります
- ブラウザからは Traefik を通して、画面と同じオリジンで呼ぶので、本番では CORS の設定は不要です

### 最初の管理者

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
