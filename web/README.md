# web

画面（`frontend/` のビルド結果）と画像を配る nginx です。`/api/` の振り分けと回数制限は、手前の Traefik（[traefik/README.md](../traefik/README.md)）が行います。`web/Dockerfile` で、画面のビルドと nginx のイメージをまとめて作ります。

## 場所ごとの扱い

| 場所 | 扱い |
|---|---|
| `/errors/429` | Traefik がログインの回数制限で 429 を返すときの本文（Problem Details、`code` は `TOO_MANY_REQUESTS`） |
| `/images/<64 文字のハッシュ>.jpg\|png` | 画像のボリュームから配る。1 年間キャッシュしてよい（`immutable`） |
| `/images/` のそれ以外 | 404（`no-store`） |
| `/assets/` | ビルドした JS、CSS、サイトのアイコン。ファイル名にハッシュが付くので、1 年間キャッシュしてよい（`immutable`） |
| `/index.html` | 毎回確認してから使う（`no-cache`）。新しいビルドを出したとき、古い画面が残らないようにするため |
| それ以外 | 画面の URL として `index.html` を返す（SPA） |

- **1 年間のキャッシュは、正常な応答（200 と 304）にだけ付けます**：それ以外の応答には `no-store` を付けて、ブラウザにも Cloudflare にも覚えさせません。`default.conf` の `map` が、応答のステータスで値を選びます。エラーの応答にも付けるため、`add_header` には `always` を付けます
- **404 に何も付けないと、止まり続けることがあります**：Cloudflare は、`Cache-Control` のない応答に自分の期間（Browser Cache TTL）を付けるので、ブラウザが 404 を 4 時間覚えます。ファイル名は内容のハッシュなので、前と同じ内容に戻すと同じ名前がまた使われます。デプロイの前から開いていたタブで古い JS の 404 を覚えたブラウザは、その JS がサーバーに戻っても 404 を使います。React Router は JS を読めないとページを読み込み直すので、覚えているあいだ、読み込みを繰り返しました。画像も、なくした画像を上げ直すと前と同じ URL になるので、同じ扱いにします

## セキュリティのヘッダー

画面、アセット、画像には、`snippets/security-headers.conf` と `csp.conf` のヘッダーを付けます。`/api/` の応答は nginx を通らず、Spring Security が付けるヘッダー（`X-Frame-Options`、`X-Content-Type-Options`、`Cache-Control` など）がそのまま届きます。

| ヘッダー | 値 | 役割 |
|---|---|---|
| `Content-Security-Policy` | 下の節 | 読み込んでよい場所を、このサイトだけに絞る |
| `X-Frame-Options` | `DENY` | ほかのサイトの枠（iframe）に埋め込ませない（クリックジャッキングの防止） |
| `X-Content-Type-Options` | `nosniff` | 内容から形式を推測させない |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | ほかのサイトへ移るときに、URL のパスを渡さない |
| `Permissions-Policy` | カメラ、マイク、位置情報などを使わない | 使わない機能を、ページから呼べないようにする |
| `Cross-Origin-Opener-Policy` | `same-origin` | ほかのサイトが開いたウィンドウから、このページを操作させない |

- **`add_header_inherit merge`**：nginx は location の中で `add_header` を書くと、server に書いた `add_header` を引き継がなくなります。画像やアセットの location では `Cache-Control` を追加するので、そのままではセキュリティのヘッダーが消えます。nginx 1.29.3 からの `add_header_inherit merge` で、server のヘッダーも引き継ぎます。`/errors/429` の location では `add_header_inherit off` にします
- **HSTS は Cloudflare で付けます**：nginx では付けません。値と理由は [docs/cloudflare.md](../docs/cloudflare.md) の「HTTPS の設定」にあります

## CSP

```
default-src 'self'; script-src 'self' 'sha256-…'; style-src 'self'; img-src 'self'; font-src 'self';
connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
```

- **インラインのスクリプトは、ハッシュで許します**：React Router は、`index.html` に 4 つのインラインのスクリプトを書き込みます（ルーターの初期の状態と、最初に読む JS の指定）。`'unsafe-inline'` にすると、どんなインラインのスクリプトも動くので、CSP で XSS を止める効き目が大きく下がります。そこで、ビルドのたびに `scripts/csp.mjs` が `index.html` のインラインのスクリプトのハッシュ（SHA-256）を計算し、そのハッシュだけを許すヘッダーを `/etc/nginx/snippets/csp.conf` に書きます。内容はビルドで決まるので、ハッシュもビルドごとに決まります
- **`style-src 'self'` のままで通ります**：shiki のコードの色は `style` 属性で付きますが、React は属性の文字列ではなく、要素の `style` のプロパティで設定します。CSP の `style-src` はプロパティでの設定を止めません
- **画像はこのサイトのものだけです**（`img-src 'self'`）：記事の本文もこのサイトの画像だけを表示します
- **ファイルを CSS や JS に埋め込ませません**：Vite は 4KB より小さいファイル（フォントの一部など）を、CSS の中に `data:` の URL で埋め込みます。`font-src 'self'` では `data:` が止められるので、フォントが読めなくなります。CSP に `data:` を追加すると緩くなるので、`frontend/vite.config.ts` の `build.assetsInlineLimit: 0` で埋め込みを止め、通常のファイルとして配っています

## アクセスのログ

nginx のログには、読者の IP アドレスを書きません。IP アドレスの入った記録は、手前の Traefik が書き、30 日で消します（[traefik/README.md](../traefik/README.md) の「アクセスログ」）。nginx のログは Docker のログに入り、日数ではなく大きさ（10MB × 3）で入れ替わるので、ここにも書くと「30 日で消す」と言えなくなるためです。

- **形式は `without_reader_ip` です**：時刻、リクエスト、ステータス、送った大きさ、参照元、ブラウザの名前だけを書きます。nginx の公式イメージの既定の形式は、`X-Forwarded-For` の IP アドレスも書くので使いません
- **`X-Forwarded-For` を読みません**：nginx から見える相手は、いつも手前の Traefik です。`set_real_ip_from` で元の IP アドレスに置き換えると、エラーのログにも読者の IP アドレスが出ます

## 確認方法

```shell
docker build -f web/Dockerfile -t web-check .
docker run --rm web-check nginx -t
```

読者の IP アドレスがログに出ないことは、CI の `web-image` が、`X-Forwarded-For` を付けたリクエストを送って確認します。

ヘッダーが付くことと、CSP に止められた読み込みがないことは、E2E で本物の構成につないで確認します（[e2e/README.md](../e2e/README.md)）。
