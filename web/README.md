# web

画面（`frontend/` のビルド結果）を配り、`/api/` を backend へ中継する nginx です。`web/Dockerfile` で、画面のビルドと nginx のイメージをまとめて作ります。

## 場所ごとの扱い

| 場所 | 扱い |
|---|---|
| `/api/login` | backend へ中継する。同じ IP アドレスからは 1 分に 5 回まで（続けて 5 回までは待たずに通す）。超えたら 429 |
| `/api/admin/images` | backend へ中継する。画像のアップロードのため、本文は 11MB まで |
| `/api/` | backend へ中継する |
| `/images/<64 文字のハッシュ>.jpg\|png` | 画像のボリュームから配る。1 年間キャッシュしてよい（`immutable`） |
| `/images/` のそれ以外 | 404 |
| `/assets/` | ビルドした JS と CSS。ファイル名にハッシュが付くので、1 年間キャッシュしてよい（`immutable`） |
| `/index.html` | 毎回確かめてから使う（`no-cache`）。新しいビルドを出したとき、古い画面が残らないようにするため |
| それ以外 | 画面の URL として `index.html` を返す（SPA） |

## セキュリティのヘッダー

画面、アセット、画像には、`snippets/security-headers.conf` と `csp.conf` のヘッダーを付けます。`/api/` の応答には付けず、Spring Security が付けるヘッダー（`X-Frame-Options`、`X-Content-Type-Options`、`Cache-Control` など）をそのまま返します。両方で付けると、同じヘッダーが 2 つ並ぶためです。

| ヘッダー | 値 | 役割 |
|---|---|---|
| `Content-Security-Policy` | 下の節 | 読み込んでよい場所を、このサイトだけに絞る |
| `X-Frame-Options` | `DENY` | ほかのサイトの枠（iframe）に埋め込ませない（クリックジャッキングの防止） |
| `X-Content-Type-Options` | `nosniff` | 中身から形式を推測させない |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | ほかのサイトへ移るときに、URL のパスを渡さない |
| `Permissions-Policy` | カメラ、マイク、位置情報などを使わない | 使わない機能を、ページから呼べないようにする |
| `Cross-Origin-Opener-Policy` | `same-origin` | ほかのサイトが開いたウィンドウから、このページを操作させない |

- **`add_header_inherit merge`**：nginx は location の中で `add_header` を書くと、server に書いた `add_header` を引き継がなくなります。画像やアセットの location では `Cache-Control` を足すので、そのままではセキュリティのヘッダーが消えます。nginx 1.29.3 からの `add_header_inherit merge` で、server のヘッダーも引き継ぎます。`/api/` の location では `add_header_inherit off` にします
- **HSTS はまだ付けません**：HTTPS で公開するとき（5c-3）に、Cloudflare で付けます

## CSP

```
default-src 'self'; script-src 'self' 'sha256-…'; style-src 'self'; img-src 'self'; font-src 'self';
connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
```

- **インラインのスクリプトは、ハッシュで許します**：React Router は、`index.html` に 4 つのインラインのスクリプトを書き込みます（ルーターの初期の状態と、最初に読む JS の指定）。`'unsafe-inline'` にすると、どんなインラインのスクリプトも動くので、CSP で XSS を止める効き目が大きく下がります。そこで、ビルドのたびに `scripts/csp.mjs` が `index.html` のインラインのスクリプトのハッシュ（SHA-256）を計算し、そのハッシュだけを許すヘッダーを `/etc/nginx/snippets/csp.conf` に書きます。中身はビルドで決まるので、ハッシュもビルドごとに決まります
- **`style-src 'self'` のままで通ります**：shiki のコードの色は `style` 属性で付きますが、React は属性の文字列ではなく、要素の `style` のプロパティで設定します。CSP の `style-src` はプロパティでの設定を止めません
- **画像はこのサイトのものだけです**（`img-src 'self'`）：記事の本文もこのサイトの画像だけを表示します
- **ファイルを CSS や JS に埋め込ませません**：Vite は 4KB より小さいファイル（フォントの一部など）を、CSS の中に `data:` の URL で埋め込みます。`font-src 'self'` では `data:` が止められるので、フォントが読めなくなります。CSP に `data:` を足すと緩くなるので、`frontend/vite.config.ts` の `build.assetsInlineLimit: 0` で埋め込みを止め、普通のファイルとして配っています。E2E の CSP の確認で見つかりました
- **E2E で確かめます**：ブラウザが CSP で止めた読み込みがあると、コンソールにエラーが出ます。E2E は、そのエラーがないことを確かめます

## 回数制限と、元の IP アドレス

- **`/api/login` は、IP アドレスごとに 1 分に 5 回まで**です（`limit_req`、`burst=5 nodelay`）。超えると、nginx が 429 と Problem Details（`code` は `TOO_MANY_REQUESTS`）を返します。パスワードを総当たりで試されるのを遅くするためです
- **元の IP アドレスは `X-Forwarded-For` から取ります**：公開すると、リクエストは Cloudflare Tunnel（cloudflared のコンテナ）を通って届きます。そのままでは、nginx から見える相手は、いつも cloudflared のコンテナです。そこで、手前の中継が家の中や Docker のネットワーク（`10.0.0.0/8`、`172.16.0.0/12`、`192.168.0.0/16`、`127.0.0.1`）からなら、`X-Forwarded-For` を右から読み、最初の外の IP アドレスを元の相手とします（`real_ip_recursive on`）。外から `X-Forwarded-For` を偽って送っても、Cloudflare が右端に本当の IP アドレスを足すので、それが使われます
- **家の中からは偽れます**：家のネットワークの機器は信頼する中継として扱うので、家の中からは `X-Forwarded-For` で回数制限を逃れられます。家の中は信頼する前提にしています
- **元が HTTPS だったことも伝えます**：手前の中継から届いた `X-Forwarded-Proto` があれば、そのまま backend に渡します（なければ nginx が受けた方式）。backend は `server.request.header.forwarded.strategy: web-server` で、これを受け取ります

## 確かめ方

```shell
docker build -f web/Dockerfile -t web-check .
docker run --rm --add-host backend:127.0.0.1 web-check nginx -t
```

ヘッダーと回数制限は、E2E（`e2e/`）で、本物の backend につないで確かめます。
