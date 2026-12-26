# backend の設計

backend の設計と、そう決めた理由です。コードにはコメントを書かないので、理由はここに書きます。起動とテストは [README](../README.md)、API は [api.md](api.md) にあります。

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

## ドメインモデル

公開ページと管理画面の違いは、ドメインでは分けません。リードモデルで分けます。公開ページ用のリードモデルには公開中の記事だけを入れ、管理画面用のリードモデルには下書きも入れます。

| 対象 | 保存のしかた |
|---|---|
| 記事 | イベントソーシング |
| プロフィール | 通常のテーブル（1 行だけ） |
| 運営者情報 | 通常のテーブル（1 行だけ） |
| 管理者アカウント | 通常のテーブル |

プロフィール、運営者情報、管理者アカウントには、個人情報が入ります。イベントは削除できないので、個人情報を持つものはイベントソーシングの対象にしません。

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

- 記事は必ず下書きとして作り、公開は別の操作にします
- 削除済みの記事は、編集も公開も非公開もできません。削除しても、本文はイベントストアに残ります
- 文字数は、Unicode のコードポイントで数えます。絵文字も 1 文字です
- すでにその状態になっている操作では、イベントを発生させません。公開中の記事の公開、非公開の記事の非公開、削除済みの記事の削除、内容が変わらない編集がこれにあたります。同じ操作を繰り返しても、結果が変わらないようにするためです
- 下書きの記事は、非公開にできません。まだ公開していないためです
- slug の重複は、集約だけでは検査できません。集約は、ほかの記事の slug を知らないためです。`homepage_command.post_slugs` テーブル（`slug` が主キー）に、イベントの追記と同じトランザクションで slug を登録します。ほかの記事が使っている slug なら `DuplicateSlugException` を投げ、409 の `POST_SLUG_DUPLICATED` を返します
- slug を変更すると、元の slug はほかの記事が使えるようになります。削除した記事の slug は、登録したまま残ります。削除した記事の URL を、別の記事が引き継がないようにするためです
- slug を一度公開したら変えないのは、公開した URL を切らないためです
- Markdown から HTML への変換は、表示する側で行います。変換した HTML はサニタイズします。本文に書いたスクリプトが公開ページで動くのを防ぐためです
- 画像はイベントストアの外に保存し、本文からは URL で参照します。画像を扱うようになっても、イベントの形は変わりません
- 予約投稿の機能はありません。作るときは、`PostScheduled` を追加します

### プロフィール

サイトの持ち主のプロフィールです。1 件だけ持ちます。

| 項目 | 制約 |
|---|---|
| 名前 | 前後の空白を除いて 1〜50 文字 |
| 自己紹介 | Markdown。0〜5,000 文字 |
| リンク | 0〜10 個。表示名は 1〜30 文字。URL は `https://` で始まり、ホストがあり、ユーザー名やパスワードを含まない 2,000 文字までの URL |
| 経歴 | 0〜30 件。1 件は、始まりの年月、終わりの年月（今も続くなら空）、組織（1〜100 文字）、役割（0〜100 文字）、説明（0〜1,000 文字）。終わりは始まりより前にできない |

- **個人情報は Git に入れません**：プロフィールの内容は、管理画面から入力して DB に保存します。初期データを SQL や設定ファイルで用意することもしません。リポジトリを公開しても、個人情報が出ないようにするためです。DB のバックアップも Git に入れません
- **ログに出しません**：`Profile` と、参照の Output の `toString` は、内容を出さずにバージョンだけを出します
- **リンクは `https://` だけ**：`javascript:` などの URL を許すと、リンクを押したときにスクリプトが動きます（XSS）。画面で防ぐだけでなく、サーバーでも受け付けません。`http://` も、通信が暗号化されないので受け付けません
- **メールアドレスは載せません**：公開ページに載せると、収集されてスパムが届くためです。メールアドレスは、法律で求められる運営者情報にだけ載せます。連絡先は、SNS や GitHub のリンクで代わりにします。`mailto:` のリンクも受け付けません
- **写真は載せていません**：画像の仕組みは記事のために作りました（「画像」の節）。プロフィールの写真は、必要になったら追加します
- **1 件だけ**：テーブルの主キーを `id = 1` に固定する CHECK 制約で、2 件目を作れないようにしています。集約は ID を持ちません
- **楽観ロック**：保存するときに、画面が読んだときのバージョンを `If-Match` で渡します。まだ登録していなければ、代わりに `If-None-Match: *` を渡します（application には、期待するバージョン 0 として渡ります）。違えば `VERSION_CONFLICT` です。同時に初めて保存しても、2 つ目は主キーの重複で書き込めず、`VERSION_CONFLICT` になります
- **リンクと経歴は JSONB の列**：プロフィールはいつも全体を一緒に読み書きするので、別のテーブルに分けません。保存した JSON は、読むときに値オブジェクトで検査します

### 運営者情報

サイトを運営する人の情報です。フランスで事業のサイトを出す人が公開する項目（mentions légales）を持ちます。1 件だけ持ちます。

| 項目 | 制約 |
|---|---|
| 氏名 | 前後の空白を除いて 1〜100 文字 |
| 住所 | 前後の空白を除いて 1〜300 文字。改行を入れられる |
| 電話番号 | `+33` のように国番号から書く。`+` のあとは数字と空白だけで、空白を除いて 8〜15 桁、空白を含めて 26 文字まで |
| メールアドレス | 254 文字まで |
| SIREN | 9 桁の事業者番号。最後の桁は検査用の数字なので、打ち間違いを見つけられる |
| TVA 番号 | なくてもよい。`FR`、2 桁の数字、同じ事業者の SIREN の順に並ぶ。2 桁は SIREN から計算する検査用の数字なので、打ち間違いを見つけられる |

- **プロフィールとは別の集約です**：プロフィールは自分を紹介する文章で、好きなときに書き換えます。運営者情報は法律で求められる項目で、変わる理由が違います。住所と電話番号を、自己紹介の API に混ぜないためでもあります
- **公開する項目だけを持ちます**：入れた内容は、すべて `GET /api/publisher` で公開されます。公開しない情報は、ここに入れません
- **個人情報の扱い、1 件だけにするしくみ、楽観ロックは、プロフィールと同じです**：内容は管理画面から入れ、Git にもログにも出しません

### 画像

記事の本文に貼る画像です。イベントソーシングにはせず、ファイルと、情報だけを持つテーブル（`homepage_image.images`）で扱います。画像は作ったら変わらないので、変更の履歴を持つ意味がないためです。

- **置き場所はファイルです**：Docker のボリューム `images` に置き、nginx が直接配ります。backend は `HOMEPAGE_IMAGES_DIR`（Compose では `/var/lib/homepage/images`）に書き、nginx は同じボリュームを読み取り専用で `/usr/share/nginx/images` に載せます
- **置き場所は差し替えられます**：application の `ImageStorage` と `ImageProcessor` はインターフェースで、ファイルに書く実装（`FileSystemImageStorage`）と ImageIO で処理する実装（`JavaImageProcessor`）は infrastructure にあります。R2 などに移すときは、`ImageStorage` の実装を追加し、nginx の `/images/` の行き先を変え、ファイルを `rclone` などでそのままコピーします。本文に書いた URL は変わりません
- **名前は、処理したあとの内容の SHA-256 です**：同じ画像を二度保存しても 1 つのままで、内容が変わらない限り URL も変わりません。そのため、nginx は `Cache-Control: public, max-age=31536000, immutable` で配れます
- **受け取った画像は、読み込んでから書き出し直します**：撮影場所などのメタデータ（EXIF）が消え、画像に見せかけた別のファイル（中にスクリプトを含む SVG や HTML など）も残りません。形式は、ファイル名や Content-Type ではなく、ファイルの先頭のバイトで判断します
- **写真の向きは、書き出す前に反映します**：スマートフォンの写真は、画素は横向きのまま、EXIF の Orientation で「90 度回して表示する」と書いています。EXIF を削除すると向きの情報も失われるので、先に画素を回します。ImageIO は Orientation を読まないので、`ExifOrientation` が JPEG の APP1 から自前で読みます。外から来るデータなので、すべての読み取りで範囲を確認し、少しでも異常があれば「向きの指定なし」として扱います
- **大きさの制限**：ファイルは 10MB まで（Spring の multipart の設定と、Traefik の `image-body-limit` の 11MiB）。画素数は 4,000 万まで。画素数は、画像を展開する前にヘッダーから読んで確認します。小さなファイルで巨大な画像を作り、メモリを使い切らせる攻撃（解凍爆弾）を防ぐためです。幅が 1,600px を超える画像は、縦横比を保って縮めます
- **形式は JPEG と PNG だけです**：書き出すときも同じ形式にします。JPEG の品質は 0.85 です。PNG は透明を保ちます。WebP と HEIC は、ImageIO が読めないので受け付けません
- **ファイルは一時ファイルに書いてから名前を変えます**：書きかけのファイルが配られないようにするためです。権限は `rw-r--r--` にします。一時ファイルの既定の権限（`rw-------`）のままだと、別のユーザーで動く nginx が読めません
- **ボリュームの持ち主**：backend のイメージで `/var/lib/homepage/images` を `app` の持ち物として作っておきます。空の名前付きボリュームをコンテナに載せると、そのイメージの同じ場所の中身と持ち主と権限が写ります。nginx のイメージには `/usr/share/nginx/images` がないので、web が先に起動してもボリュームは空のままです。backend が載せたときに `app` の持ち主が写るので、backend（`app` ユーザー）が書けます。web と backend の起動の順番は決めていません。nginx は backend とやり取りしないので、どちらが先でも動きます
- **ファイルを書いてから、情報をテーブルに入れます**：テーブルへの書き込みが失敗すると、ファイルだけが残ります。名前が内容のハッシュなので、同じ画像をもう一度保存すれば同じファイルを使い、害はありません。逆の順番だと、テーブルにあるのにファイルがない状態になり得ます
- **使われなくなった画像は削除しません**：本文から画像を削除しても、ファイルは残ります。削除する仕組みは、必要になったら作ります
- **バックアップ**：画像は DB の外にあるので、`pg_dump` には入りません。毎晩の外部へのバックアップで、ボリューム `images` も R2 へ送ります（[scripts/README.md](../../scripts/README.md)）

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
- Java はジェネリクスの型を実行時に消去するので、`Id<Post>` と `Id<Image>` を引数にとる同じ名前のメソッドは定義できません。実行時に ID から集約の種類はわからないので、イベントストアの `aggregate_type` で区別します

## コードの書き方

### イミュータブル

クラスは、原則としてイミュータブルにします。

- フィールドはすべて `final` にします。値を変えたいときは、新しいオブジェクトを作って返します
- コレクションは、`List.copyOf` などで変更できないものにしてから持ちます
- 繰り返しには、`for` 文と `while` 文を使いません。Stream で書きます。値を積み上げる処理は `reduce` や `Gatherers.fold` で書き、ローカル変数に再代入しません。この規則は ArchUnit では検査できないので、レビューで確認します
- 状態による分岐は、enum に対する `switch` 式で書きます。`default` は書きません。状態を追加したときに、対応していない分岐がコンパイルエラーになるためです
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
- NullAway は、Error Prone の仕組みの上で、`@NullMarked` のパッケージだけを検査します（JSpecify モード）。null を返す、`@Nullable` の値を確認せずに使う、空かもしれない `Optional` に `get()` を呼ぶ、といった誤りをコンパイルエラーにします。jOOQ の生成コードは検査しません。テストでは、AssertJ の `isNotNull()` などの検査も、null の確認として扱います
- 注釈と NullAway は、実行時には働きません。そのため、domain のコンストラクタでは `Objects.requireNonNull` で null を拒否します。null を渡して、この守りを確認するテストでは、そのテストのメソッドにだけ `@SuppressWarnings("NullAway")` を付けます
- 空を許さない値は、値オブジェクトのコンストラクタで検査します（例：`Title` は空白だけの文字列を拒否する）。その型を使うことで、null でも空でもないことが保証されます
- Bean Validation の `@NotBlank` などは、presentation の DTO でだけ使います。バリデーターを呼ばないと検査されないので、domain の保証には使えません

あってもなくてもよい値の書き方は、層によって分けます。

| 場所 | 書き方 | 理由 |
|---|---|---|
| domain、application の Input と Output | `Optional`（record の要素と戻り値） | 値がないかもしれないことを型に出し、使う側に扱いを書かせるため。ただし、値がないことを状態として表せるなら、状態ごとに型を分けることを先に考えます |
| メソッドの引数 | `Optional` を使わない | 呼ぶ側が `Optional` で包む手間が増え、null の `Optional` も渡せてしまうため。必要なら、メソッドを分けます |
| presentation の DTO（リクエストとレスポンス） | `@Nullable` | JSON の null とそのまま対応させるため。Bean Validation の `@NotNull` で必須を検査するため（`@NotNull @Nullable String` は、「読み込んだ直後は null かもしれないが、検査で必須にする」という意味です）。OpenAPI の仕様書に、必須かどうかを正しく出すため |
| 外部との境界（設定の読み込み、保存する JSON の形、jOOQ の列） | `@Nullable` | Spring、Jackson、jOOQ が null を入れてくるため |

境界では、層を進むときに変換します。controller は `Optional.ofNullable(entry.end())` で Input に渡し、Output の `Optional` は `orElse(null)` でレスポンスに変えます。

### 参照透過

domain のメソッドは、同じ引数なら必ず同じ結果を返すようにします。

- domain は、現在時刻、乱数、ID の生成を自分で読みません。現在時刻は `Instant now` として、ID は `Id` として引数で受け取ります
- 現在時刻と ID は、application が `Clock` と `IdGenerator` から取得して渡します
- 業務の規則に反したときは例外を投げます。同じ入力なら必ず同じ例外になるので、結果が入力だけで決まる性質は保たれます
- application と infrastructure は、DB の読み書きなどの副作用を扱う場所なので、参照透過にすることは求めません

### Lombok

Lombok は、業務の意味を持たない定型のコードを削除するためにだけ使います。

| 注釈 | domain 以外 | domain |
|---|---|---|
| `@RequiredArgsConstructor` | 使う。Spring の Bean のコンストラクタインジェクションに使う | 使わない |
| `@Slf4j` | 使う | 使わない |
| そのほかすべて（`@Getter`、`@Builder`、`@With`、`@Value`、`@Data`、`@NonNull` など） | 使わない | 使わない |

- domain で使わないのは、生成されたコードが見えないと、完全コンストラクタで保証している内容を読み取れなくなるためです
- `@Builder` を使わないのは、必須の項目を書き忘れてもコンパイルが通り、実行するまで気づけないためです。引数の取り違えは、引数を値オブジェクトの型に分けることで、コンパイル時に防ぎます
- `@With` を使わないのは、手で書いたコンストラクタの引数の順序とフィールドの順序が違うと、同じ型の値を黙って取り違えるためです
- この規則は、`lombok.config` で守らせます。`backend/lombok.config` は、許可していない注釈をコンパイルエラーにします。`domain` のディレクトリの `lombok.config` は、`@RequiredArgsConstructor` とロガーの注釈もコンパイルエラーにします
- 設定に載っていない注釈が増えたときに備えて、domain のソースに `lombok` の文字列がないことを `DomainSourceTest` でも確認します

### コメント

ソースコードには、原則としてコメントを書きません。リポジトリ全体の決まりです（[README.md](../../README.md) の「リポジトリ全体の決まり」）。コードを読んでもわからない理由（ライブラリの不具合を避ける書き方など）があるときだけ書きます。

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

### application の構成

application は、一番上を集約で分け、その下を `command`、`query`、`projection` に分けます。ユースケースごとにディレクトリを作ります。

```
application/
  post/
    command/
      PostCommandExecutor.java  command の中で共有するもの（読み込み、振る舞い、追記）
      draftpost/
        DraftPost.java          ユースケース
        DraftPostInput.java     入力
        DraftPostOutput.java    出力
      editpost/
      publishpost/
      unpublishpost/
      deletepost/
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
      checkpostprojectionhalted/
      markpostreadmodelbuilt/
      checkpostreadmodelbuilt/
  profile/
    command/
      saveprofile/
    query/
      findprofile/
  publisher/
    command/
      savepublisher/
    query/
      findpublisher/
  image/
    ImageStorage.java           画像の保存と処理のインターフェース
    ImageProcessor.java
    command/
      uploadimage/
  admin/
    command/
      registerinitialadmin/
    query/
      findadmincredentials/
  error/
    UseCaseFailures.java        例外を失敗の種類に分類する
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
- 画面に合わせた検索（例：公開中の記事をタグで絞って新しい順に並べる）は、リポジトリに追加しません。リードモデルを読む query が担当します

メソッドの名前は、集約の保存の方式で決まります。

| 保存の方式 | 対象 | 読み出し | 作成と変更 | 削除 |
|---|---|---|---|---|
| イベントソーシング | 記事 | `findById` | `append` | `append` |
| 通常のテーブル | 管理者、プロフィール、運営者情報 | `findById`、`findBy<キー>`。1 件だけの集約は `find` | `save` | 必要になったら `remove` |

- **イベントソーシング**：イベントストアの行は更新も削除もしないので、作成、変更、削除はすべて `append` でイベントを追記します。記事を削除しても、`PostDeleted` が 1 つ増えるだけです。`append` には、読んだときのバージョンを渡します（「イベントストア」の節を参照）。`save` という名前にしないのは、上書きではなく追記することと、楽観ロックを効かせることが、名前から読み取れなくなるためです
- **通常のテーブル**：行が集約の今の状態そのものです。`save` は、行がなければ追加し、あれば集約の全体で上書きします。集約を引くキーごとに `findBy<キー>` を作ります（例：管理者の `findByLoginId`）。削除は、必要な集約にだけ `remove` を作ります。プロフィールの `save` は、読んだときのバージョンも受け取り、違えば上書きしません（`save(profile, expectedVersion)`）
- 管理者の `addIfLoginIdIsUnused` は、最初の管理者を作るための例外的なメソッドです。同じログイン ID があればエラーにせず何もしないという振る舞いを、名前で示しています。管理者の情報を変更する機能を作るときに `save` を追加し、そのときにこのメソッドを残すかを見直します
- プロジェクションがリードモデルを書き換える処理は、リポジトリではありません。application の `<集約>/projection` に置くインターフェースとして作ります。リードモデルは再構築できる使い捨てのデータなので、集約のリポジトリと同じ規則は当てはめません

### コントローラーの分け方

同じ集約でも、公開用と管理用でコントローラーを分けます（例：`PublicPostController` と `AdminPostController`、`PublicProfileController` と `AdminProfileController`）。

- **使う人と認証が違う**：公開用は誰でも、管理用はログインした管理者だけが使います。認証は、`SecurityConfiguration` が「`/api/admin/**` はログインが必要」とパスで決めています。管理用のコントローラーはクラス全体を `/api/admin/` の下に置くので、管理用の API を、うっかり認証のないパスに作ることを防げます
- **返す内容が違う**：公開用は、下書きを見せず、ID とバージョンも返しません。読み取りのユースケースも分けています（`ListPublishedPosts` と `ListAdminPosts`）
- **名前で役割を示す**：公開用は `Public`、管理用は `Admin` で名前を始めます。名前とパスが食い違わないことを、アーキテクチャテストで確認します

### 依存のルール

- **domain は他のレイヤーに依存しません。** Spring や jOOQ のクラスも使いません。リポジトリはインターフェースだけを domain に置き、infrastructure で実装します
- **presentation と application では、プリミティブな型を使います。** ドメインの型を外に出しません。presentation はリクエストを application の Input に変換し、application が Input をドメインの値オブジェクトに変換します
- **入力の形式は presentation で検証します。** 必須の項目が欠けていないかといった検証は、DTO で Bean Validation（`@NotNull` など）を使って行います。Java には Kotlin のような非 null 型がないためです
- **値の制約は domain で検証します。** 文字数の上限などは、値オブジェクトが生成時（record のコンパクトコンストラクタなど）に検証します
- **domain の例外は、違反の内容を持ちます。** 値の制約の違反は `InvalidValueException`（どの値か）、記事の状態に合わない操作は `PostRuleViolationException`（理由）で表します。プログラムの誤りを表す検査（例：復元するイベントの順序）は、`IllegalArgumentException` のままにし、500 になります。API の応答への変換は、[api.md](api.md#エラーの変換の流れ) の「エラーの変換の流れ」にあります
- **状態はイベントでだけ変わります。** 集約の振る舞いが返したイベントを追記し、そのイベントを適用して次の状態を作ります

### アーキテクチャテスト

依存のルールとコードの書き方のルールは、ArchUnit のテスト（`ArchitectureTest`）で確認します。違反すると、`./gradlew test` が失敗します。

| ルール | 内容 |
|---|---|
| `@NullMarked` の付け忘れ | jOOQ の生成コードを除くすべてのパッケージに、`@NullMarked` が付いている |
| domain の独立 | domain は、ほかのレイヤー、jOOQ の生成コード、Spring、jOOQ、Bean Validation、Lombok に依存しない |
| レイヤーの依存の向き | presentation は application だけを使う。application は presentation と infrastructure から、domain は application と infrastructure から使われる。presentation と infrastructure は、どのレイヤーからも使われない |
| ユースケースどうしの独立 | `application.<集約>.<command か query か projection>.<ユースケース>` のパッケージは、互いに依存しない |
| ユースケースの置き場所 | application の `@Service` は、`command`、`query`、`projection` のどれかの下のユースケースのディレクトリに置く |
| ユースケースの形 | ユースケースの公開メソッドは `execute` だけ |
| 書き込むユースケースのトランザクション | `command` と `projection` のユースケースの `execute` には `@Transactional` を付ける。付け忘れると、途中で失敗したときに書き込みの一部だけが残る。ユースケースのテストはクラス全体を 1 つのトランザクションで包むので、付け忘れをテストでは見つけられない。`query` のユースケースは対象にしない。管理画面用のクエリは、リードモデルを待つあいだ DB の接続を持ち続けないよう、わざとトランザクションを張らないため |
| コントローラーの名前とパス | `@RestController` のうち、名前が `Admin` で始まるものは、すべての API を `/api/admin/` の下に置く。名前が `Public` で始まるものは、`/api/admin/` の下に API を置かない。管理用の API を、認証のないパスに作ってしまう事故を防ぐ |
| 記事の query の読み先 | `application.post.query` は `PostRepository` を使わない。記事の query は、リードモデルだけを読む |
| jOOQ の生成コードの範囲 | jOOQ の生成コードを使えるのは、infrastructure だけ |
| 一番上のパッケージ | `yoneyama.dev.homepage` に置けるのは `HomepageApplication` だけ。レイヤーの規則は、どのレイヤーにも属さないクラスを調べないので、レイヤーの外に置いたクラスをここで止める |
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
- 集約は、自分のバージョン（適用したイベントの数）を持ちます。楽観ロックの期待値には、集約のバージョンではなく、画面から `If-Match` で受け取ったバージョンを使います（「イベントストア」の節）

### コマンドの流れ

```mermaid
sequenceDiagram
  participant C as Controller<br/>（presentation）
  participant S as ユースケース（例：PublishPost）<br/>（application）
  participant R as Repository<br/>（infrastructure）
  participant ES as イベントストア<br/>（homepage_command）
  participant A as 集約<br/>（domain）

  C->>S: execute(Input)（If-Match のバージョン = n を含む）
  S->>R: findById(id)
  R->>ES: 集約の ID でイベントを古い順に読む
  ES-->>R: イベントの一覧
  R->>A: イベントを古い順に適用して復元
  R-->>S: 集約
  S->>A: 振る舞いを呼ぶ
  A-->>S: 発生したイベント
  S->>R: append(id, n, イベント)
  R->>ES: 今のバージョンが n と一致すれば追記する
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
| `payload` | `JSONB` | イベントの内容 |
| `occurred_at` | `TIMESTAMPTZ` | イベントが起きた時刻 |

- **追記だけ**：イベントの行は更新も削除もしません。過去の事実を書き換えないためです。DB のトリガーで、`UPDATE`、`DELETE`、`TRUNCATE` を拒否します
- **追記の直列化**：追記するトランザクションは、最初に `pg_advisory_xact_lock` でロックを取ります。identity の採番順とコミットの順は一致しないので、ロックがないと、プロジェクションが後からコミットされたイベントを読み飛ばします。ロックを取ると、コミットの順が `position` の順と一致します。書き込むのは管理者 1 人なので、直列化しても性能は問題になりません
- **追記の手順**：`PostRepository.append(id, 期待するバージョン, イベント)` は、1 つのトランザクションの中で次の順に処理します
  1. advisory lock を取る
  2. 集約の今のバージョンが、期待するバージョンと一致するかを確認する
  3. slug を登録する
  4. イベントを、バージョンを 1 ずつ増やしながら書き込む
- **トランザクションの強制**：`append` は `@Transactional(propagation = MANDATORY)` です。トランザクションの外で呼ぶと例外になります。advisory lock は、トランザクションの外ではすぐに外れてしまうためです。トランザクションは、application のコマンドが始めます
- **楽観ロック**：期待するバージョンと今のバージョンが違えば、`VersionConflictException` を投げ、412 の `VERSION_CONFLICT` を返します。ロックの中で確認するので、確認してから書くまでの間に、ほかの書き込みは割り込めません。`(aggregate_id, version)` の一意制約は、確認をすり抜けたときの最後の安全策として残します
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
- リードモデルは、イベントから何度でも再構築できる「使い捨て」のデータです。形を変えたいときは、新しいテーブルとチェックポイントを追加し、イベントを最初から適用し直します（「リードモデルの再構築」）
- プロフィール、運営者情報、管理者アカウントは通常のテーブルなので、この流れを通りません

### プロジェクションの実行

プロジェクションは、コマンドとは別のトランザクションで、非同期に実行します。

```mermaid
flowchart TD
  t1["コマンドのコミットの直後"] --> check
  t2["30 秒ごとのポーリング"] --> check
  t3["起動したとき<br/>（止まっていたら再開してから）"] --> check
  check{"新しいイベントはあるか<br/>（ロックせずに確認する）"}
  check -->|"ない"| idle["何もしない"]
  check -->|"ある"| lock{"チェックポイントの行を<br/>FOR UPDATE SKIP LOCKED で取れたか"}
  lock -->|"取れない"| other["ほかの backend が処理中。<br/>次の機会を待つ"]
  lock -->|"取れた"| apply["100 件まで読み、リードモデルに適用し、<br/>チェックポイントを進める<br/>（1 つのトランザクション）"]
  apply -->|"処理できないイベント"| halt["止める<br/>（failed_at と failure を記録）"]
  apply -->|"100 件ちょうどだった"| check
  apply -->|"残りなし"| built["作り終えた記録（built_at）が<br/>なければ書く"]
```

- **読む順序**：イベントストアを `position` の順に読みます。どこまで処理したかは、`homepage_query.projection_checkpoints` テーブルにプロジェクションごとに記録します
- **トランザクション**：リードモデルの更新とチェックポイントの更新は、同じトランザクションで行います。途中で落ちても、再実行すると同じ状態になります
- **起動のきっかけ**：コマンドがコミットした直後に、同じプロセスのプロジェクションを起こします。取りこぼしに備えて、定期的なポーリングも行います
- **失敗したとき**：イベントを処理できなかったら、そのプロジェクションを止めてログを出します。イベントを飛ばすと、リードモデルが気づかないうちに壊れるためです。止めたことはチェックポイントの行の `failed_at` と `failure` に記録するので、どの backend でも止まります。DB に接続できないといった一時的な失敗では止めず、次の機会に再開します
- **実行する数**：backend を複数動かしても、1 つのプロジェクションを同時に処理するのは 1 つの backend だけです。処理のトランザクションの最初に、チェックポイントの行を `SELECT ... FOR UPDATE SKIP LOCKED` で取ります。行を取れなかった backend は、何もせずに次の機会を待ちます。ロックはトランザクションの終わりに外れるので、backend が落ちても残りません
- **一度に処理する数**：1 つのトランザクションで処理するイベントは 100 件までです。残りがあれば、続けて次のトランザクションで処理します
- **新しいイベントがないとき**：チェックポイントの行をロックする前に、新しいイベントがあるかをロックせずに確認します。なければ、ロックを取らずに終わります。行のロックは WAL への書き込みとコミットの書き出しを伴うので、何もないポーリングのたびにストレージ（ラズパイの SD カードなど）へ書き込むことになるためです。読み取りだけのトランザクションは WAL に書き込みません
- **ポーリングの間隔**：`homepage.projection.polling-interval`（既定は 30 秒）で決めます。保存した直後の反映はコミット直後の起動が担うので、ポーリングは取りこぼしを拾うための保険です。間隔を延ばしても、画面に反映される速さは変わりません。`homepage.projection.auto-run` を `false` にすると、コミット直後の起動もポーリングも行いません。テストで、プロジェクションを手で実行するときに使います
- **保存した直後の表示**：プロジェクションは非同期なので、保存した直後はリードモデルがまだ古いことがあります。コマンドは、追記したイベントの `position` を返します。管理画面用のクエリは、その `position` を受け取り、リードモデルが追いつくまで最大 1 秒待ってから返します。追いついたかどうかは DB のチェックポイントで判断するので、コマンドとクエリが別の backend に届いても動きます。待っている間は DB の接続を持ち続けないよう、管理画面用のクエリはトランザクションを張りません。応答と画面の動作は、[api.md](api.md) の「保存した直後の管理画面の表示」を参照してください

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

- **イベントとの対応**：`PostDrafted` で行を作り、`PostEdited` で内容を書き換え、`PostPublished` と `PostUnpublished` で状態を変え、`PostDeleted` で行を削除します
- **食い違いの検出**：行を書き換えるときは、`version` が 1 つ前のイベントの番号と一致する行だけを対象にします。対象の行がなければ例外にして、プロジェクションを止めます。イベントの取りこぼしや、リードモデルの手での変更に気づくためです
- **タグを配列で持つ理由**：タグは 1 記事に 5 個までで、読み方は「タグで絞る」と「記事と一緒に表示する」だけです。別のテーブルに分けるより、書き込みも読み取りも単純になります。タグごとの件数が必要になったら、再構築します

### 止めたプロジェクションの再開

backend が起動したときに、`failed_at` と `failure` を `NULL` に戻して再開します。DB を手で変更する必要はありません。

- プロジェクションが止まる原因（プロジェクションのバグ、読めないイベント）は、同じイベントを何度処理しても同じ結果になります。時間がたっても直らないので、直すにはコードを直してデプロイします。デプロイで backend が起動するので、そこが再開に適したタイミングです
- 直っていないまま再開しても、同じイベントでまた失敗し、ロールバックして止まるだけです。リードモデルは壊れません
- 管理画面から再開する API は作りません。外から呼べる操作を増やさないためです
- 止まったことは、エラーのログのほかに、`homepage_projection_halted`（止まっていれば 1）というメトリクスでも分かります。backend は 30 秒ごとに DB で確かめた値を覚えておき、Prometheus にはその値を返します。取得のたびに DB へ問い合わせないので、DB が止まってもメトリクスの取得は待たされません。Grafana がこのメトリクスを見て、1 が 1 分続くと ntfy でスマホに通知します。止まってから通知が届くまでは、およそ 2〜3 分です（[monitoring/README.md](../../monitoring/README.md)）
- `failure` に例外のメッセージを入れないのは、メッセージに記事の内容や SQL の値が混ざることがあるためです。詳しい内容はログで見ます

### リードモデルの再構築

リードモデルの形を変えるときは、テーブルに版の番号を付けて、新しい版を横に作ります。版は記事の集約の `version`（イベントの通し番号）とは別のものです。いまは 2 つ目の版（`posts_v2`）です。最初の版（`posts`）と列は同じで、この仕組みを確認するために再構築しました。`migration/sql` の V9 が `posts_v2` を追加し、V10 が `posts` を削除します。

| もの | 内容 |
|---|---|
| テーブル | 版ごとに分ける（`posts`、`posts_v2`） |
| チェックポイント | 版ごとに行を分ける（`name` が `posts`、`posts_v2`） |
| 作り終えた記録 | チェックポイントの行の `built_at`。最後まで一度作り終えた日時 |

1 台ずつの入れ替え（ローリングアップデート）では、次のように進みます（`posts` から `posts_v2` に替えたときの例）。

```mermaid
sequenceDiagram
  participant M as マイグレーション
  participant Old as 古い backend
  participant New as 新しい backend
  participant T as Traefik

  M->>M: posts_v2 と、位置 0 のチェックポイントの行を追加する
  Note over Old: posts を読み書きし、リクエストを受け続ける
  New->>New: posts_v2 にイベントを最初から適用する
  New-->>T: 作り終えるまで「準備中」（OUT_OF_SERVICE）
  Note over T: 新しい backend にはリクエストを送らない
  New->>New: 残りがなくなったら built_at を書く
  New-->>T: UP
  T->>New: リクエストを送り始める
  Note over Old: 次の台の入れ替えで止まる。posts は更新されなくなる
  M->>M: 次のデプロイで posts とチェックポイントの行を削除する（V10）
```

- **作りかけのリードモデルを読ませないため**：新しい backend が作りかけのテーブルを読むと、読者には記事が欠けて見えます。管理画面では、反映を待っても追いつかず `READ_MODEL_LAGGING` になります
- **作り終えた記録を DB に持つ理由**：backend のメモリーだけで覚えると、起動し直すたびに「準備中」から始まります。そのときプロジェクションが止まっていると、追いつけないので `UP` になれません。2 台とも同じ状態になり、サイト全体が止まります。DB に持てば、一度作り終えたあとは、起動し直してもすぐに `UP` になります
- **作り終えた記録は処理のトランザクションの外で書きます**：100 件ずつの処理を最後まで続けたあとに、別のトランザクションで「止まっていない」と「新しいイベントがない」を確認してから書きます（`MarkPostReadModelBuilt`）。書く前に落ちても、次に起動したときに同じ確認をして書くだけです。書き込みは `built_at` が空の行だけを対象にするので、2 台が同時に書いても、最初の日時が残ります
- **一度 `UP` になったら、`OUT_OF_SERVICE` に戻しません**：作り終えたあとにプロジェクションが止まっても、リードモデルは少し古いだけで、読者には表示できます。「準備中」に戻すと、2 台とも外れてサイト全体が止まります。止まったことは、管理画面の `READ_MODEL_HALTED` とエラーのログで分かります。health は一度 `UP` になったら、DB に問い合わせずに `UP` を返します
- **作り終えるまでの時間の上限**：起動してから 4 分半で healthy にならないと（[README](../README.md) の「動かすときの設定」）、`scripts/rolling-update.sh` は失敗し、前のイメージに戻します。記事が数百件なら数秒で終わります
- **入れ替えに失敗したら、自動で前のイメージに戻ります**：`scripts/rolling-update.sh` が戻します。そのあとの扱いは、[traefik/README.md](../../traefik/README.md) の「失敗したら自動で前のイメージに戻す」にあります
- **古いテーブルを同じデプロイで削除しない理由**：入れ替えの途中は、古い backend が古いテーブルを使い続けます。同じマイグレーションで削除すると、古い backend が失敗し、リクエストを受ける台がなくなります

次に版を上げるときの手順です。

1. マイグレーションで `posts_v3` のテーブルを作り、チェックポイントに `('posts_v3', 0)` の行を追加する
2. `JooqPostProjectionCheckpoint` の `NAME` と、jOOQ のクラス（`POSTS_V2`、`PostsV2Record`）を新しい版に変える。テストも同じ名前に変える
3. `scripts/rolling-update.sh` で入れ替える。版を上げたときは、`docker compose up -d --build` で 2 台を同時に再作成しない（2 台とも「準備中」になる）
4. 次のデプロイで、古いテーブルとチェックポイントの行を削除するマイグレーションを出す

## jOOQ のコード生成

jOOQ のクラスは、ビルドのたびに `migration/sql` の SQL から生成します（DDLDatabase）。DB は不要です。

- 生成先は `build/generated-src/jooq/main`、パッケージは `yoneyama.dev.homepage.jooq` です。Git では管理していません
- Docker のビルドでも生成するので、`backend/Dockerfile` は `migration/sql` をイメージにコピーしています
- Docker のビルドでは、Gradle が取ってきた依存を BuildKit のキャッシュ（`RUN --mount=type=cache,target=/root/.gradle`）に置きます。ソースを変えると jar を作る層は作り直されますが、依存はキャッシュに残るので、Pi で毎回取り直しません。以前の `./gradlew dependencies` を先に流す層は、依存の一覧を解決するだけで jar の多くを取ってこず、効いていませんでした。キャッシュは、`scripts/deploy.sh` が 7 日より古いビルドのキャッシュを消すときに一緒に消えます
- jOOQ のコード生成の版は、Spring Boot が管理する jOOQ の版に合わせて、`build.gradle.kts` に `3.21.9` と書いています。Spring Boot を上げるときは、合わせて確認します

DDLDatabase は内部で H2 を使うので、マイグレーションの SQL には次の制約があります。

- 主キーや一意制約を付ける文字列の列は、`TEXT` ではなく `VARCHAR` にします。H2 は `TEXT` を CLOB として扱い、インデックスを作れません
- `JSONB` の列は、`JSONB` ではなく `JSON` の型で生成されます。forcedType で `JSONB` を指定します
- `XID8` 型は使えません。H2 がこの型を知らないためです
- H2 が読めない SQL（PL/pgSQL の関数やトリガー、配列の列の GIN インデックスなど）は、`-- [jooq ignore start]` と `-- [jooq ignore stop]` で囲みます。コード生成のときだけ読み飛ばされます
