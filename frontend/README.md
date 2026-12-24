# homepage-frontend

homepage の画面です。React と TypeScript で作り、Vite でビルドします。ビルドしたファイルは、`web/Dockerfile` で nginx に載せて配信します。

公開ページ（記事、プロフィール）と管理画面（ログイン、記事とプロフィールの編集）を、1 つのアプリにまとめます。API は backend が提供し、形は `api/openapi.json`（リポジトリの直下）で決まります。

## 使っているもの

| 対象 | 使うもの | 理由 |
|---|---|---|
| 画面遷移 | React Router v8（フレームワークモード、SPA モード） | 公開ページを、あとでサーバー側の描画（SSR）に切り替えられる形で作るため |
| API の呼び出し | openapi-fetch と、openapi-typescript で生成した型 | backend の API と型がずれないようにするため。パス、パラメーター、応答の型が、仕様書とそのままつながる |
| サーバーのデータ | TanStack Query と openapi-react-query | 読み込み、キャッシュ、保存のあとの読み込み直し、定期的な状態の確認（更新のバナー）を素直に書けるため。openapi-react-query で、仕様書の型が TanStack Query まで通る |
| 入力フォーム | React Hook Form と Valibot | 入力の制約を、backend の値オブジェクトとそろえて書けるため。Valibot は使う関数だけがビルドに入るので、Zod より管理画面のコードが小さくなる（圧縮して 35 KB → 15 KB） |
| Markdown の表示 | react-markdown、remark-gfm、rehype-sanitize、shiki | 本文を HTML にするときにサニタイズし、コードを色分けするため。remark-gfm で表、打ち消し線、脚注を書ける |
| 文字 | JetBrains Mono、Noto Sans JP（@fontsource） | 自分のサーバーから配り、外部のフォント配信に頼らないため |
| CSS | vanilla-extract | CSS を TypeScript で書き、ビルドのときに通常の CSS に変えるため。画面を表示するときに JS で CSS を作らない |
| 構成図 | Mermaid（ビルドのときだけ） | 直下の README の構成図と同じ書き方で書き、読者には絵だけを配るため |
| 書き方と書式の検査 | Biome | 検査と書式の整えを、1 つの道具で行うため |
| 型の検査 | TypeScript（strict） | null になり得る値や型の誤りを、コンパイルで止めるため |
| 設計の層の検査 | Steiger | FSD の層の向きを守らせるため |
| テスト | Vitest、Testing Library、MSW、Playwright | 部品と画面を利用者と同じ操作で確認し、API は偽の応答で置き換えるため。通しの確認は Playwright で 1 本作り、リポジトリ直下の `e2e/` に置く（[e2e/README.md](../e2e/README.md)） |

### 選ばなかったもの

| 候補 | 選ばなかった理由 |
|---|---|
| axios | 呼び出すたびに型を自分で付けるので、仕様書の型とつながらない。JSON の変換や共通の処理は、`fetch` と openapi-fetch でもできる |
| SWR | 小さく単純だが、保存、公開、削除、楽観ロックの失敗、保存直後の反映待ちなど、操作のあとの扱いが多い管理画面では、TanStack Query のほうが素直に書ける（`useInfiniteQuery`、`useMutation` のあとのキャッシュの無効化、条件付きの `refetchInterval`、React Router の読み込みとの連携） |

## 起動

```shell
npm run setup:tools   # 初回と、tools/openapi の依存が変わったとき
npm ci
npm run dev
```

- 開発用のサーバーは、`/api` へのリクエストを backend（`http://localhost:8080`）に転送します。backend は IntelliJ か `docker compose` で先に起動します
- **API の型の生成は、`tools/openapi/` に分けています**：openapi-typescript は TypeScript 7 では動かないので、TypeScript 6 で動かします。画面は TypeScript 7 を使います。openapi-typescript の依存の指定は TypeScript 5 までですが、6 でも同じ型ができることを確かめて、`overrides` で 6 を使わせています。npm は、同じパッケージの 2 つの版を、ほかのパッケージの都合で並べて入れられません。そのため、型の生成だけを、自分の `package.json` と lock ファイルを持つ `tools/openapi/` に入れています。openapi-typescript が TypeScript 7 に対応したら、画面の依存に戻します
- API の型は、`npm run generate:api` で `api/openapi.json` から作ります。`npm run dev`、`npm run check`、`npm test`、`npm run build` も、始める前に作り直します。`predev` のような前処理のスクリプトにしないのは、`ignore-scripts=true` の npm では前処理が飛ばされ、型が古いまま動くためです。生成した型（`src/shared/api/schema.d.ts`）は Git で管理しません
- アトリエの構成図も、同じように `npm run generate:diagrams` で `.mmd` から作り直します。2 つをまとめて流すのが `npm run generate` です。生成した図（`diagrams/*.svg`）も Git で管理しません

## 検査とテスト

```shell
npm run check   # Biome、TypeScript、Steiger、コードの書き方（scripts/check-conventions.ts）
npm test        # Vitest
```

- `npm run build` は、最初に `npm run check` を流します。検査に通らないコードは、Docker のビルドで止まり、Pi に載りません
- CI（`.github/workflows/frontend.yml`）でも、同じ検査、ビルド、テストを流します。動くときと決まりは [直下の README](../README.md) の「CI（GitHub Actions）」にあります
- **通しの確認（E2E）は `e2e/` にあります**：確認することと動かし方は [e2e/README.md](../e2e/README.md) にあります
- **ロジックは `model` と `lib` に置き、単体テストを書きます**：React に頼らない、入力から出力が決まる関数（入力の規則、API の形との変換、エラーから画面に出すものを決める処理など）です。たとえば、自己紹介を保存できなかったときの文言、競合したかどうか、どの欄を確認すべきかは、`pages/admin-profile/model/profileForm.ts` の `saveFailureOf` が決めます。境目の値やエラーの種類ごとの違いは、ここで細かく確認します
- **画面の状態やデータの取得は、無理に分けません**：`useState` やデータの取得を、テストのためだけにフックへ切り出すことはしません。フックの戻り値を確認するテストは、フックの分け方を変えるたびに壊れるためです。画面は利用者と同じように操作して確認します（Testing Library）。API の応答と状態と表示がかみ合っているかは、この画面のテストでしか分かりません
- **API は MSW で偽の応答にします**：テストの中で、API ごとに返す応答を決めます。応答の型は、生成した型（`components["schemas"][...]`）で書き、仕様書とずれないようにします。対応する偽の応答がないリクエストは、テストを失敗させます（`onUnhandledFrame: "error"`）。本物の backend にはつなぎません

## 設計（FSD）

コードを層に分け、上の層から下の層だけを使います。同じ層の、別のスライス（部品のまとまり）どうしは使い合いません。考え方は Feature-Sliced Design（FSD）に従います。

| 層 | 役割 | 例 | backend でいうと |
|---|---|---|---|
| `app` | アプリ全体の準備 | ルーター、TanStack Query、テーマ、全体の CSS | 起動の設定 |
| `pages` | 1 画面 | 記事の一覧、記事の詳細、管理画面の編集 | Controller |
| `widgets` | 複数の画面で使う大きな部品 | ヘッダー、続きを読み込む記事の一覧 | ― |
| `features` | 利用者の操作 | ログイン、記事の公開、プロフィールの保存 | コマンド |
| `entities` | 業務の対象 | 記事、プロフィール、管理者のセッション | リードモデルとクエリ |
| `shared` | 業務を知らない土台 | API の呼び出し、Problem Details の読み取り、ボタン、デザインのトークン | lib |

- **使う層は、必要になってから追加します**：使わない層は作りません。`widgets` にはヘッダーとページの枠を、`features` には記事の新規作成と編集の 2 画面で使う入力フォーム（`features/post-form`）を置きます。ヘッダーはサイトの名前と部屋（Home、Profile、Works、Blog、Contact）のナビというこのサイト固有の内容を持つので、業務を知らない `shared` には置きません。管理画面のヘッダー（`widgets/admin-layout`）は、ログアウトの操作も持ちます。`app` は組み立てだけを担う層なので、画面の部品は置きません（Steiger の `no-ui-in-app` で検査されます）
- **1 か所でしか使わない部品は、使う側に置きます**：Steiger の `insignificant-slice` は、1 か所からしか使われないスライスを、使う側にまとめるよう求めます。そのため、ログインのフォームはログイン画面（`pages/admin-login`）に、ログアウトのボタンは管理画面のヘッダーに置いています。2 か所以上で使うようになったら、`features` に移します
- **迷ったら `pages` に置きます**：2 つ以上の画面で使うようになったら、そのときに下の層へ移します。最初から完璧に分けようとしません
- **スライスは入口（`index.ts`）からだけ使います**：`entities/post` の外からは、`entities/post/index.ts` が公開したものだけを使います
- **規則は Steiger で守らせます**：層の向きと、入口からだけ使うことを検査します。backend の ArchUnit にあたります

```
src/
  app/
    routes/        ルートのファイル。薄く保ち、pages の画面を呼ぶだけ
    root.tsx       ルーター、TanStack Query、テーマ
  pages/           home、work、post-list、post-detail、profile、contact、not-found、admin-login、admin-post-list、admin-post-new、admin-post-edit、admin-profile
  widgets/         site-layout（公開ページの枠）、admin-layout（管理画面の枠とログアウト）
  features/        post-form（記事の入力フォーム、入力の規則）
  entities/        post（一覧と 1 件の読み込み、タグ）、admin-post（管理用の読み込み、状態、反映待ちの表示）、profile、session（ログインの確認）
  shared/
    api/           API の呼び出し、Problem Details の読み取り、生成した型、QueryClient
    ui/            Markdown の表示などの部品
    lib/           日付の表示など
    config/        サイトの名前
    theme/         vanilla-extract のトークン（色、余白、文字）と、スマホ向けのメディアクエリ
```

- **ルートのファイルと pages の分担**：React Router の決まりで、ルートのファイルは `src/app/routes/` に置きます。ルートのファイルには、URL とデータの読み込み（`clientLoader`、SSR にしたあとは `loader`）だけを書き、表示は `pages` の画面に任せます
- **管理画面は `/admin` の下に置き、読み込みを分けます**：公開ページを見る人は、管理画面のコードを読み込みません。管理画面のコードが見えても、データは backend の認証が守ります

## 画面遷移と描画

- **SPA モードで動かします**：今の nginx の構成のまま、ビルドしたファイルを配信します
- **公開ページは、あとで SSR に切り替えられます**：SPA では、記事ごとの OGP（SNS で共有したときのタイトルと画像）を出せず、検索エンジンにも不利です。必要になったら、設定を `ssr: true` にし、公開ページの読み込みを `clientLoader` から `loader` に変えます。Node のコンテナが 1 つ増えます。管理画面は SPA のままにします
- **SSR に切り替える時期は決めていません**：記事の共有や検索が必要になったときに決めます

## 公開ページ

| URL | 画面 | データの読み込み |
|---|---|---|
| `/` | ホーム（1 階の平面図と最新の記事 5 件。狭い画面では部屋の一覧） | 画面の中で `useInfiniteQuery`（書庫と同じキャッシュ） |
| `/posts` | 記事の一覧（`?tag=` でタグの絞り込み） | 画面の中で `useInfiniteQuery`。「もっと見る」で `nextCursor` を渡す |
| `/posts/:slug` | 記事の詳細 | `clientLoader` で `queryClient.ensureQueryData` |
| `/profile` | 玄関（自己紹介、経歴、技術スタック） | `clientLoader` で `queryClient.ensureQueryData` |
| `/work` | アトリエ（実績。1 件目はこのサイトの構成） | ― |
| `/contact` | 郵便受け（連絡先） | `clientLoader` で `queryClient.ensureQueryData`（自己紹介を読む） |
| それ以外 | ページが見つかりません | ― |

- **すべての画面を `routes/site.tsx` の枠に入れます**：ヘッダーと `<main>` を持ち、`ErrorBoundary` もここに置きます。エラーのときもヘッダーが残り、ほかのページへ移れます
- **ナビとパンくずは、部屋の表から作ります**：サイトを家の間取りに見立て、公開ページを部屋に分けます。部屋の URL と名前は `widgets/site-layout/model/sections.ts` の 1 か所にまとめ、ルートのファイルは `handle` で、どの部屋のページかを宣言します（`export const handle = { section: "library" } satisfies SiteHandle`）。枠は `useMatches()` のいちばん深い宣言から、ナビで今いる部屋と、パンくず（`1F PLAN › 書庫 — Blog › 記事のタイトル`）を決めます。記事の詳細は、読み込んだ記事のタイトルを `handle.crumb` でパンくずの最後に足します。記事が見つからず `clientLoader` が 404 を投げたときは、読み込んだ記事がないので、タイトルは足しません。枠に届くルートのデータには型がないので、`entities/post` の `postTitleOf` が形を確かめてからタイトルを取り出します（`as` で型を決めつけません）。部屋を増やすときは、表に 1 行足し、ルートに `handle` を書くだけです。部屋のページの見出し（`roomHeading`）、書庫へのリンク、アトリエのページの title も、同じ表の名前とパスから作ります。`entities/post` のタグのリンクだけは、`entities` が上の層の `widgets` を使えないので、`/posts` を直接書きます。どの部屋にも当たらない URL では、パンくずは `1F PLAN` だけにします
- **ホームは 1 階の平面図です**：部屋の番号、本文、位置は `pages/home/model/planRooms.ts` の表に 1 部屋 1 行で書きます。位置は図面（SVG の `viewBox`、1200 × 760）の座標で書き、画面では % に直して図面の上に重ねます。% に直す計算は `shared/lib` の `drawing.ts` にあります。壁の芯から 14 ずつ内側に置くので、座標は図面の壁と同じ数で読めます。部屋は、玄関（Profile）、アトリエ（Works）、書庫（Blog）、郵便受け（Contact）の 4 つだけです。どの部屋にもページがあり、部屋の全体がリンクになります。ページのない部屋は描きません。部屋の文字は、名札（番号と日本語の部屋の名前、「01 玄関」）と、その下の黄色い英語 1 語（「Profile」）の 2 段にします。黄色には英語 1 語だけを置き、「玄関 — Profile」のように 2 つの言葉を並べません。部屋は `section` を持ち、部屋の名前、英語の 1 語、行き先を部屋の表（`sections.ts`）から作ります。リンクの文言（`hint`）は「記事の一覧」のように行き先の中身を書き、部屋ごとに持ちます。前に付く「→」は、平面図の部品が足します。玄関には、ヘッダーと重なる名前や、上の帯と重なる肩書きと場所を書かず、一言の紹介（`introduction`）だけを置きます。サイトを動かしている設備は平面図に描かず、アトリエの実績に任せます。本文の行は折り返しません。本文のない部屋は、本文の行を出しません。図面は読み上げから隠し（`aria-hidden`）、部屋の文字とリンクだけを読ませます。幅が 760px 以下（`compactScreen`）では図面を隠し、玄関と同じ一言の紹介と、同じ表から作ったリンクの一覧を出します。一覧の 1 行には、名札、英語の 1 語、行き先の中身（`hint`）を並べます
- **見つからない記事は 404 として扱います**：`POST_NOT_FOUND` を受けたら `clientLoader` が `data(null, { status: 404 })` を投げ、枠の `ErrorBoundary` が「ページが見つかりません」を表示します。ほかの失敗では「見つからない」とは言わず、表示できなかったことだけを伝えます
- **自己紹介がまだないことは、エラーにしません**：`PROFILE_NOT_FOUND` なら「自己紹介はまだありません」と表示します。そのときも、玄関の図面と技術スタックは出します
- **玄関の技術スタックは、画面の中の表です**：API に技術スタックの項目がないので、分野と使う技術を `pages/profile/model/techStack.ts` に 1 行ずつ書きます。名前、自己紹介、経歴、リンクは API から読みます。経歴は CAREER の線に黄の四角を置いた年表、技術スタックは SKILLS の表にし、広い画面では左右に並べ、狭い画面では縦に積みます
- **一覧は画面の中で読み込みます**：「もっと見る」で読み足した分は、`clientLoader` の戻り値ではなく TanStack Query のキャッシュに積むためです
- **ホームも図面の 1 枚として描き、平面図の下に最新の記事を 5 件並べます**：ホームは部屋のページと同じ枠（`SheetFrame`）に入れ、上の帯の左に肩書きと場所（技術はアトリエと玄関のページに任せるので書きません）、右に図面の番号（`SHEET A-100 — 1F PLAN / S=1:100`）を置きます。戻る先がないので、戻るリンクは置きません。平面図は枠の幅いっぱいに描くので、枠に入れても大きさは変わりません。平面図の下には「最新の記事」の欄を置き、`GET /api/posts` の最初のページから 5 件を、API が返す順（公開した日の新しい順）のまま並べます（`pages/home/model/latestPosts.ts`）。5 件を取り出すだけなので、API に件数の指定は足しません。書庫と同じ `usePublishedPosts` を使うので、ホームから書庫へ移ると、読み込んだ記事がそのまま出ます。列は DATE、TITLE、TAG の 3 つで、書庫と同じく行全体が記事へのリンクです。見出しの横に書庫へのリンク（「→ 記事の一覧」）を置き、見出しの前には平面図の書庫と同じ名札（「03 書庫」、`planRooms` の `plateOf`）を飾りとして添えます。記事を読み込めないときは、平面図はそのままにして、記事の欄だけで伝えます。記事へ案内するボタンは、この欄と行き先が重なるので置きません
- **部屋のページは図面の 1 枚として描きます**：玄関、アトリエ、書庫、記事、郵便受けは、`widgets/site-layout` の `Sheet` の枠に入れます。枠の上の帯に、左に戻るリンク（記事は書庫、ほかは 1F PLAN。`Sheet` には戻り先の部屋の id だけを渡し、行き先と「書庫に戻る」の文は部屋の表から作ります）、右に図面の番号（`SHEET A-103 — LIBRARY / 図面リスト` など）を置き、その下の見出しがページの `<h1>` です。部屋のページは、どれも同じ枠を使います。`Sheet` は、枠と帯だけを描く `SheetFrame` に、戻るリンクと見出しを入れたものです。ホームは `SheetFrame` を直接使います
- **アトリエは、実績を 1 ページに並べます**：実績は `pages/work/model/works.ts` の表に 1 件ずつ書き、画面は表の順に同じ形で出します。1 件は、番号（W-01）と名前、2〜3 行の説明、期間と担当、コードへのリンク、使ったもの（MATERIALS）、図、工夫したところ（DETAILS）です。増える数が少なく、本人がコードで書くので、API や管理画面は使いません。1 件目は「このサイトの構成」です。「自宅の」「1 台」とは書きません。2 件目を足して 1 画面で見渡せなくなったら、先頭に目次を足します
- **構成図は Mermaid で書き、ビルドのときに絵（SVG）に変えます**：元の文は `pages/work/model/diagrams/` の `.mmd` で、`npm run generate:diagrams`（`scripts/render-diagrams.ts`）が同じ場所に `.svg` を作ります。Mermaid をブラウザで動かすと、図 1 枚のために圧縮して 900 KB を超えるコードを読者に配ることになり、CSP の `style-src` もゆるめる必要があるためです。Mermaid は 13 からブラウザなしで絵を作れます。Mermaid の出す SVG は色を `style` 属性の変数で持つので、スクリプトがその場の色に置き換え、`style` 属性をなくします。色は `shared/theme/palette.ts` から渡します。図は `<img>` で置くので、CSP は `img-src 'self'` のままで足り、中身は `alt` の文章で伝えます。`<img>` の中の SVG には、ページで読み込んだフォントが届かないので、文字は端末のゴシック体で出ます。構成を変えたら、`.mmd`、`works.ts` の `alt`、[直下の README](../README.md) の構成図をそろえて直します
- **幅が 760px 以下では、構成図を簡単な図に替えます**：全部を載せた図（`site.mmd`、幅 1116）を縮めると文字が読めないので、流れの骨組みだけの図（`site-compact.mmd`、幅 372）をそのままの大きさで出し、全部の図は、下のボタンで画面いっぱいに開きます（`FigureDialog`、`<dialog>`）。名前が `-compact` で終わる図は、スクリプトが細い画面向けの文字の大きさと間隔で描きます。開いた図は、押した所が真ん中に来るように 3 倍にし、もう一度押すと全体に戻します。＋ と − では、見えている真ん中を保って 1 段ずつ、5 倍まで変えます。動かすのは枠のスクロールです。拡大したあとのスクロールの位置は `pages/work/model/figureZoom.ts` で計算します。キーボードで押したときは押した位置がないので、真ん中を拡大します。隠れているほうの図は読み込みません（`loading="lazy"`）
- **郵便受けは、自己紹介のリンクを連絡先として並べます**：backend に問い合わせを受け取る API がないので、フォームは置きません。一行の案内のあとに、自己紹介のリンクのうち `https://` のものを、別のタブで開くリンクとして並べます。自己紹介がない（`PROFILE_NOT_FOUND`）か、出せるリンクがなければ、「連絡先はまだありません」と表示します
- **書庫のタグの絞り込みは、読み込んだ記事のタグから作ります**：backend にタグの一覧の API がないので、読み込んだ記事に付いたタグを、最初に出た順に 1 つずつ並べます（`pages/post-list/model/tagChips.ts`）。先頭は「すべて」です。どれも `?tag=` を付けた `/posts` へのリンクで、今のタグには `aria-current="page"` を付けます。絞り込んでいるときに並ぶのは、その記事たちに付いたタグだけです。絞り込んだタグの記事が 1 件もなくても、そのタグは選んだ状態で出します。件数は出しません（全体の件数を返す API がないため）
- **書庫の 1 行目は記事の slug です**：通し番号の代わりに slug を出します。行全体が記事へのリンクで、リンクの名前は記事のタイトルです（タイトルのリンクの `::after` を行に広げています）。SLUG、TITLE、DATE、TAG の列の見出しは見た目のためのもので読み上げから隠し、代わりに行の中の slug、公開日、タグの前に、読み上げにだけ届く名前（`shared/ui` の `visuallyHidden`）を置きます
- **`meta` の `loaderData` は undefined のことがあります**：SPA モードでは、最初の `clientLoader` が終わる前にも `meta` が呼ばれます。生成された型は undefined を含まないので、`meta` の中で undefined を確認します（直さないと、記事の URL を直接開いたときに画面が落ちます）

### Markdown の表示

- **サニタイズしてから色分けします**：`rehypePlugins` は `[rehypeSanitize, rehypeHighlightCode]` の順です。逆にすると、shiki が付けた `style` をサニタイズが削除してしまいます。shiki の出力は自分のコードが作るものなので、サニタイズのあとに置けます
- **react-markdown は、本文に書かれた HTML を要素にしません**（rehype-raw を使わないため）。`javascript:` のリンクも、react-markdown が取り除きます。rehype-sanitize はその上の 2 つ目の守りで、脚注などで本文から作る `id` に `user-content-` を付け、ページの要素の `id` と衝突させません
- **shiki は、使うときだけ読み込みます**：コードブロックのない本文では、shiki を読み込みません。文法も、本文に出てくる言語の分だけ読み込みます（全部で約 770 KB あるため）。対応する言語は `shared/ui/markdown/highlight.ts` の一覧にあるものだけで、ほかの言語は色分けせずに表示します
- **正規表現は JavaScript のエンジンを使います**（`shiki/engine/javascript`）：WebAssembly を読み込まずに済みます
- **配色は、サイトに合わせた自前のテーマです**（`codeTheme.ts`）：キーワードは黄、文字列はミント、型は白の太字、コメントは薄い紫
- **外へのリンク**：`http://` と `https://` のリンクは、別のタブで開き、`rel="noopener noreferrer"` を付けます
- **画像は、このサイトの画像だけを表示します**：`/images/<64 文字のハッシュ>.jpg|png` の形の URL だけを `<img>` にし、遅延読み込み（`loading="lazy"`）にします。ほかの URL の画像は読み込まず、`[画像: 説明]` と表示します。外部の画像は、読者の閲覧を外部に通知する追跡に使われることがあり、CSP も `img-src 'self'` に絞れるためです（[web/README.md](../web/README.md)）

## 管理画面

| URL | 画面 |
|---|---|
| `/admin/login` | ログイン |
| `/admin` | 記事の一覧（下書き、非公開を含む） |
| `/admin/posts/new` | 記事を書く（下書きとして保存） |
| `/admin/posts/:id` | 記事の編集、公開、非公開、削除 |
| `/admin/profile` | 自己紹介の編集 |

- **ログインの確認は、管理画面の枠（`routes/admin/layout.tsx`）の `clientLoader` で行います**：`GET /api/admin/session` が 401 なら、`/admin/login?next=元の URL` へ移します。成功すれば CSRF トークンを受け取り、メモリに持ちます。画面を読み込み直してもセッションの Cookie は残るので、ここでトークンを受け取り直せます
- **ログイン後の戻り先は、`/admin` の下のパスだけにします**（`pages/admin-login/lib/returnPath.ts`）：`next` に外のサイトの URL を入れて、ログインのあとに偽のサイトへ移らせる手口（オープンリダイレクト）を防ぎます。`next` を URL として読み、パスとクエリだけを取り出すので、移る先は必ず同じサイトの中です
- **CSRF トークンは、openapi-fetch のミドルウェアが付けます**（`shared/api/csrf.ts`）：GET、HEAD、OPTIONS 以外のリクエストに、受け取ったヘッダー名でトークンを付けます。ログアウトしたら忘れます
- **ログアウトしたら、TanStack Query のキャッシュを全部削除します**：下書きの本文などが、メモリに残らないようにします
- **楽観ロック**：画面は、読んだときの `version` を持ち、保存、公開、非公開、削除のたびに応答の `version` に更新します。次の操作では、それを `If-Match` で送ります。412 の `VERSION_CONFLICT` なら、ほかの画面で変更されたことを伝え、「最新の内容を読み込み直す」ボタンを出します。保存していない変更は、読み込み直すと消えることを、ボタンの横で伝えます
- **画像を貼る**：本文の上の「画像を貼る」から JPEG か PNG（10MB まで）を選ぶと、`POST /api/admin/images` に `multipart/form-data` で送り、本文のカーソルの位置に `![画像の説明](/images/…)` を差し込みます。「画像の説明」は、画像の内容に書き換えます（画面を読み上げる人のための代わりの文になります）。形式と大きさは、送る前にも確認します。openapi-typescript は、バイナリの `multipart` の項目を文字列の型にします。そのため、`body` には型を満たすだけの空の `file` を渡し、実際の `File` は `bodySerializer` で `FormData` に入れて送ります
- **画像のアップロードのテスト**：jsdom の `File` を Node の `fetch` で送ると、送る長さの計算が食い違い、内容を読めません。そのため Vitest では、CSRF のヘッダー、`multipart/form-data` であること、本文への差し込み、エラーの表示を確認し、本物の画像を送って配られるまでは E2E で確認します
- **公開と非公開は、保存してから行います**：フォームに保存していない変更があるあいだは、ボタンを押せません。公開されるのは、保存された内容だからです
- **削除は、ブラウザの確認（`window.confirm`）を通してから送ります**
- **保存した直後の表示**：コマンドが返した `position` を `entities/admin-post` のメモリに覚え（`rememberPosition`）、管理用の参照の `minPosition` に渡します。URL には載せません。読み込み直すと忘れますが、そのときは少し前の内容が見えるだけです。応答の `readModel.status` が `LAGGING` なら「保存した内容を反映しています」と表示し、`GET /api/admin/read-models/posts` を 1.5 秒ごとに呼びます。`CAUGHT_UP` になったら「最新の内容を読み込む」ボタンを出します。編集中の内容が入れ替わらないよう、自動では読み込み直しません。`HALTED` なら「反映が止まっています」と表示します。新しく作った記事がまだリードモデルにないとき（503 の `READ_MODEL_LAGGING`）は、1 秒ごとに 10 回まで読み直します
- **管理用の参照は、キャッシュをすぐ古いものとして扱います**（`staleTime: 0`）：ほかの画面で保存した内容を、画面を開くたびに読み直します
- **入力の規則は、backend の値オブジェクトとそろえます**：Valibot で同じ規則を書き、送る前に項目ごとに通知します。文字数は、backend と同じくコードポイントで数えます（絵文字は 1 文字）。backend が返した `VALIDATION_FAILED`、`POST_SLUG_DUPLICATED`、`POST_SLUG_LOCKED` も、該当する項目に表示します
- **自己紹介を初めて保存するときは `If-None-Match: *` を送ります**：`PROFILE_NOT_FOUND` なら新規作成として扱い、2 回目からは `If-Match` を送ります
- **管理画面は検索エンジンに載せません**：`<meta name="robots" content="noindex">` を付けます。管理画面のコード（Valibot、React Hook Form など）は、管理画面のルートだけが読み込みます

## API の呼び出し

- **型は `api/openapi.json` から生成します**：手で型を書きません。backend の API が変わったら、`api/openapi.json` の差分を見て、画面を直します
- **`fetch` は、呼ぶたびに `globalThis.fetch` を読みます**（`shared/api/client.ts`）：openapi-fetch は、作ったときの `fetch` を覚えてしまいます。テストでは MSW があとから `fetch` を差し替えるので、覚えた `fetch` のままだと、偽の応答を通らずに本物の通信に出てしまいます
- **null の扱い**：応答の項目は、すべて必須です。null になり得る項目だけが `string | null` のような型になります。backend の `@Nullable` と同じ意味です
- **エラー**：失敗した応答は、Problem Details（`application/problem+json`）です。画面は `code`（例：`VERSION_CONFLICT`）からメッセージを作ります。backend は `detail` を返しません
- **`If-Match` の値**：応答の本文の `version` から、`ETag` と同じ形（`"3"`）の値を作ります（`shared/api/entityTag.ts`）。楽観ロックの決まりは [backend/docs/api.md](../backend/docs/api.md) にあります
- **一覧のページ分け**：`nextCursor` を次の `cursor` に渡します。画面は「もっと見る」ボタンで続きを読みます
- **一時的な失敗だけを、2 回までやり直します**（`shared/api/retry.ts`）：backend につながらないときと、backend の予期しないエラー（`INTERNAL_ERROR`）だけを、0.5 秒、1 秒と待ってやり直します。DB を再作成するときなどの 1 秒に満たない途切れを、読者に見せないためです。記事がない、ログインが切れた、回数制限、反映待ちなどは、やり直しても結果が変わらないので、やり直しません。やり直すと、「ページが見つかりません」の表示が遅れるだけです。書き込み（保存や公開）は、二重に保存しないよう、やり直しません。画面のテストも同じ決まりで動かし、待ち時間だけを 0 にしています

## 状態の置き場所

| 状態 | 置き場所 |
|---|---|
| サーバーから来るデータ | TanStack Query |
| 入力フォーム | React Hook Form |
| URL に出すもの（タグなど） | URL のパラメーター |

全体で共有する状態の置き場所（Redux などのストア）は、作りません。必要になったら考えます。

## セキュリティ

- **Markdown は必ずサニタイズします**：サニタイズの方法は「Markdown の表示」の節にあります。`dangerouslySetInnerHTML` は使いません
- **リンクの URL**：プロフィールのリンクは backend が `https://` だけに絞っています。画面でも `https://` で始まるものだけを表示し（玄関と郵便受けで同じ `entities/profile` の `httpsLinksOf` を使います）、外へのリンクには `rel="noopener noreferrer"` を付けます
- **CSP**：nginx が付けます。shiki の色分けが `style-src 'self'` のままで表示できる理由も、[web/README.md](../web/README.md) の「CSP」にあります
- **セッションと CSRF**：ログインのセッションは、backend の Cookie（`HttpOnly`）で持ちます。画面の JS からは読めません。CSRF トークンは、ログインと `GET /api/admin/session` の応答で受け取り、メモリにだけ持ちます。`localStorage` には、トークンもデータも保存しません
- **開発のときの Cookie**：セッションの Cookie には `Secure` を付けています。`http://localhost` は、Chrome と Firefox では安全な接続として扱われるので、Cookie が送られます。Safari では送られないことがあるので、開発には Chrome か Firefox を使います
- **css-what を 8.1.0 に上書きしています**（`package.json` の `overrides`）：vanilla-extract が使う css-what 6 系に、`npm audit` が中程度の注意を 2 件出していたためです。css-what は、ビルドのときに自分たちが書いた CSS のセレクターを確認するためだけに使われ、ブラウザに届くコードには入りません。そのため実際の危険はほぼありませんが、直ったもの（8.1.0）があるので上げました。上げる前と後で、生成される CSS が同じであること、誤ったセレクターがビルドで止まることを確認しています。vanilla-extract が新しい css-what を使うようになったら、上書きを外します

## 見た目

いつも紺の背景で、明るい配色は作りません。文字は白、記事のタイトルとフォーカスの枠は黄、リンクとタグはミントです。色の値は `shared/theme/palette.ts` にまとめ、CSS のトークン（`theme.css.ts`）と、構成図を描くスクリプトが同じ値を使います。`npm run check` が、`shared/theme` の外の `.css.ts` にある色の値（`#` から始まる値と `rgb(` などの関数）を止めます。Markdown の色分け（`shared/ui/markdown/codeTheme.ts`）は、shiki に色の値そのものを渡す必要があるので、対象の外です。

- 紺の上のコントラスト比は、白が 12.8、黄が 8.7、ミントが 8.9 です
- 公開ページの背景は、図面の方眼紙のような 20px の格子です（色は `grid` のトークン）。格子は公開ページの枠（`SiteLayout`）にだけ付け、管理画面は無地のままにします
- 文字は、日本語と本文が Noto Sans JP、サイトの名前、日付、タグ、コードが JetBrains Mono です
- 記事の本文は、図面の中の幅 46em までの列に、左揃えで並べます。行の高さは文字の 2 倍です。本文の見出し（`##`）は下に線を引き、コードは枠線のある濃い紺の箱に入れます。この見た目は `shared/ui/markdown` で決めるので、管理画面のプレビューと自己紹介も同じになります
- 記事の図面の帯には、記事の slug を図面番号（`<slug> — DETAIL`）として出します。前後の記事へのリンクは作りません
- 部屋のページの枠（`Sheet`）は、ミントの 1px の線で囲み、紺を少し透かして方眼を薄く見せます。図面の番号や戻るリンクは JetBrains Mono、見出しは Noto Sans JP の細い字です
- 書庫は、SLUG、TITLE、DATE、TAG の 4 列の図面リストです。slug が長いときは列の中で折り返します。幅が 560px 以下では列の見出しを隠し、slug、タイトル、日付とタグの 3 段に積みます
- タイトルの改行は `word-break: auto-phrase` で、日本語の文節の切れ目に寄せます
- リンクの矢印（`←`、`→`、`↗`）と文字のあいだは、空白ではなく `gap` で空けます：押しやすくするためにリンクを `inline-flex` にしているので、中の空白は並べるときに消え、「←1F PLAN に戻る」のように詰まってしまうためです
- 平面図の色も、トークンを使います。図面にしか使わない 4 色（通り芯、家具、壁、部屋の本文）は、トークンの `drawing` にまとめます。部屋の文字の大きさは図面の幅に比例させ（`cqw`）、どの幅でも壁の内側に収めます。文字の大きさは、図面が 1000px のときの大きさで書きます（`scaledWithPlan`）。公開ページの列（トークンの `width.page`、82rem）は、左右の余白（最大 56px ずつ）を除いた中身が 1200px になる幅です。平面図は部屋の文字が読める幅として 1200px が要るので、ホームの枠をこの列いっぱいにして、平面図を枠の幅で描きます。部屋のページの枠も同じ幅にそろえます。ヘッダーとパンくずも同じ列に並べ、枠の左右の端とそろえます。管理画面は入力欄が横に広がりすぎないよう、もとの 60rem（`width.admin`）のままにします
- 平面図の壁は 2.6 秒かけて引かれます。`prefers-reduced-motion: no-preference` のとき（`shared/theme` の `motionAllowed`）だけ動かします
- 平面図の部屋を押すと、図面全体がその部屋の中心へ向かって 2.6 倍に寄りながら消え、0.42 秒後にその部屋のページへ移ります（寄せる動きの 0.45 秒より少し前に移り、消えかけの図面を次のページが引き継ぎます）。2 つの時間は `pages/home/model/zoom.ts` の 1 か所で決め、CSS、移る時間、テストが同じ値を読みます。寄せている間の状態は `FloorPlan` の中の 1 つの値（行き先のパスと、寄せる中心。中心は `planRooms` の部屋の位置から計算します）だけで持ち、寄せている間は平面図に `aria-busy` を付けます。もう一度押しても 2 回目の移動は始めません。横取りするのは修飾キーのない左クリック（と Enter）だけで、Ctrl / ⌘ / Shift / Alt 付きのクリックや中クリックは、ふつうのリンクとして新しいタブなどで開きます。動きを減らす設定のとき、または `matchMedia` のない環境では、寄せずにすぐ移ります。狭い画面の部屋の一覧と、ヘッダーのナビやパンくずのリンクは寄せません
- ページが変わるたびに、中身（`<main>`）が少し大きい位置から 0.7 秒で寄ってきて現れます。`<main>` にパスを `key` として渡し、パスが変わると作り直されるので、そのたびにアニメーションが最初から動きます（同じ画面の中で検索条件だけが変わるときは作り直さず、動かしません）。これも `motionAllowed` のときだけです。拡大した中身でページの幅が一瞬広がらないよう、サイトの枠は `overflow: clip` ではみ出しを切ります

### スマホでの見え方

幅が 560px 以下をスマホとみなし、そのときだけ並べ方を変えます。条件は `shared/theme` の `narrowScreen` の 1 か所で決め、どのページも同じ値を使います。ホームの平面図とアトリエの構成図は、中の文字が読める幅が要るので、もう 1 段広い 760px 以下（`compactScreen`）で、一覧と簡単な図に切り替えます。

- **記事の表**：表の列が狭くなると、日本語は 1 文字ずつでも折り返すので、「終わ／り」のように分かれます。セルは最小の幅を 5em にし、`word-break: auto-phrase` で文節の切れ目で折り返します。それでも画面より広い表は表だけを横にスクロールさせます
- **管理画面の記事の一覧**：表の形のままだとタイトルの列が狭くなるので、1 記事を 1 つのまとまりにして、タイトルの下に状態と更新日を並べます。列の見出しは画面には出さず、読み上げのためだけに残します
- **管理画面の上の部分**：サイトの名前を 1 行目に、メニューとログアウトを 2 行目に並べます
- **入力欄の文字は 16px 以上にします**：iPhone の Safari は 16px より小さい入力欄を触ると画面を拡大します
- **E2E で確認します**：幅 375px で、記事の一覧、記事、自己紹介、管理画面が横にはみ出さないこと、文字を打つ入力欄がどれも 16px 以上であることを確認します。画像を選ぶ欄はブラウザの既定の 13.3px ですが、触ると画像を選ぶ画面が開くだけで、拡大はされないので対象から外します

## コードの書き方

backend と同じ考え方で書きます。

- **コメントは書きません**：リポジトリ全体の決まりに従います（[直下の README](../README.md) の「リポジトリ全体の決まり」）。意図は名前、型、テストの名前で表し、設計の理由は、この README に書きます。`npm run check` の最後に `scripts/check-conventions.ts` が `src` のコメントを数え、1 つでもあれば止めます（生成した API の型は除きます）。文字列や正規表現の中の `//` を数えないよう、Babel の構文解析でコメントを取り出します
- **イミュータブル**：オブジェクトと配列は書き換えず、新しいものを作ります。型には `readonly` を付けます
- **null と型**：TypeScript の `strict` に加え、`noUncheckedIndexedAccess`（配列や辞書から取り出した値を、undefined かもしれないとして扱う）を有効にします。`any` は使いません
- **部品は、引数（props）が同じなら同じ表示にします**：日時の取得や乱数は、部品の中で直接読みません
