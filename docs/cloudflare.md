# Cloudflare

サイトを外に出すための、Cloudflare 側の設定です。ドメインは Cloudflare で買い、DNS も Cloudflare に置いています。ドメインの名前、管理者のメールアドレス、トンネルの鍵は、この文書にもリポジトリにも書きません。

```mermaid
flowchart LR
  reader["読者のブラウザ"]
  subgraph cf["Cloudflare"]
    edge["HTTPS で受ける<br/>http は https へ転送"]
    access["Access<br/>管理画面だけ、<br/>メールの数字で通す"]
  end
  subgraph pi["Raspberry Pi"]
    cloudflared["cloudflared<br/>Pi から Cloudflare へ<br/>トンネルを張る"]
    traefik["Traefik"]
  end

  reader -->|"HTTPS"| edge
  edge -->|"/admin、/api/admin、/api/login"| access
  edge -->|"それ以外<br/>（トンネル）"| cloudflared
  access -->|"通った人だけ<br/>（トンネル）"| cloudflared
  cloudflared -->|"http://traefik:80"| traefik
```

| 設定 | 防ぐこと |
|---|---|
| Access | 管理画面とログインの API に、世界中から誰でも届いてしまう |
| トンネル | 家のルーターのポートを開けずに公開する。家の IP アドレスも知られない |
| HTTPS の設定 | `http://` で開かれて、途中で内容を読まれたり書き換えられたりする |
| 外からの死活監視 | Pi ごと止まったときに、Pi の中の通知（ntfy）が届かない |

Cloudflare の画面は、Cloudflare 全体のメニューの中に Zero Trust やドメインがある形です。設定は上から順に進めます。下の画面の名前は 2026 年 12 月の日本語の画面で確認したものです。画面で確認できなかったものは、公式文書の英語の名前を書いています。

## 管理画面を守る（Access）

Access がなければ、管理画面とログインの API に、世界中から誰でも届きます。ログインには回数制限がありますが、パスワードを試すこと自体はできてしまいます。Access を前に置くと、決めたメールアドレスに届く数字を入れた人しか、サイトまで届きません。その先で、さらにサイトのパスワードを入れます。

トンネルより先に設定します。トンネルの公開の行き先を登録した時点で、サイトは外から開けるようになります。Access がまだなければ、そのあいだ管理画面が誰でも開ける状態になります。

1. **ログインの方法を追加する**：Zero Trust の **ID プロバイダー** で、追加の一覧からワンタイム PIN を選びます。選ぶだけで追加されます。新しく作った Zero Trust では、最初は Cloudflare のアカウントで入る方法（Cloudflare）しかなく、ワンタイム PIN は自分で追加する必要があります
2. **ポリシーを作る**：**Access コントロール** の **ポリシー** で、アクションを許可にし、ルールの「含める」でセレクターにメールを選んで、自分のメールアドレスを入れます。「メールドメイン」は選びません。同じドメインのアドレスを持つ人が、誰でも通れてしまいます
3. **アプリケーションを作る**：**Access コントロール** の **アプリケーション** で、セルフホスト（公式文書の名前は Self-hosted）のアプリケーションを作り、次の 3 つのパスを入れて、2 のポリシーを選びます。認証のタブは「利用可能なすべての ID プロバイダーを受け入れる」をオンのままにします

   | パス | 内容 |
   |---|---|
   | `admin` | 管理画面 |
   | `api/admin` | 管理画面が使う API。本当に守りたいのはここ |
   | `api/login` | ログインの API。他人はパスワードを試すこともできなくなる |

- **メールのアカウントにも 2 段階認証を付けます**：このメールを読める人は Access を通れてしまうためです
- **公開の記事と画像は守りません**：`/`、`/posts/…`、`/api/posts` などは誰でも読めます

## トンネル

ルーターのポートを開けると、Pi が直接インターネットにさらされます。そこで、Pi の中の cloudflared から Cloudflare へつなぎに行き、読者のリクエストはそのつながりを通して届けます。

1. **トンネルを作る**：Zero Trust の **Tunnels**（ネットワーク）で、トンネルを作ります（種類は Cloudflared、環境は Docker）。画面に出る `docker run … --token …` のうち、`--token` のあとの文字列（`eyJ` で始まる）が鍵です。パスワード管理アプリに控え、コマンドは実行しません
2. **接続を待つ画面は抜けてよい**：作った直後の画面は、cloudflared がつながるまで次へ進めません。トンネルはもうできているので、一覧に戻って構いません。鍵はあとからトンネルの画面で表示し直せます
3. **行き先を登録する**：「管理画面を守る（Access）」を済ませてから行います。トンネルの **ルート** で、買ったドメイン（サブドメインなし）から `http://traefik:80` への公開の行き先を追加します。DNS に、ドメインからトンネルへの CNAME のレコードが自動で作られます
4. **Pi で起動する**：`.env` に `COMPOSE_PROFILES=public` と `CLOUDFLARE_TUNNEL_TOKEN=<鍵>` を `nano` で書き（`echo` で書くと、シェルの履歴に鍵が残ります）、`scripts/deploy.sh` を実行します。`docker compose logs cloudflared` に `Registered tunnel connection` が 4 行出れば、つながっています

- **鍵を持つ人はこのトンネルを名乗れます**：自分の機械でこのトンネルを動かし、読者のリクエストを受け取れてしまいます。ファイルやチャットに貼らないでください。漏れたときは、トンネルの **Overview** の **Tunnel token** で **Rotate token** を押し、**Also disconnect existing replicas** を選んでから、もう一度 **Rotate token** を押します（公式文書「Tunnel permissions」の名前）。選ばないと、古い鍵ですでにつながっている cloudflared は動き続けます。選ぶと Pi の cloudflared も切れてサイトが止まるので、すぐに `.env` を新しい鍵に書き換えて `scripts/deploy.sh` を実行します
- **Traefik は Pi の中からしか開けません**：Traefik のポート（8080）は `127.0.0.1` だけに出しています（[traefik/README.md](../traefik/README.md) の「設定」）。ほかの機械から開けると Access を通らないので、家のネットワークにつながった機械が乗っ取られたときに、そこから管理画面のログインを試せてしまいます。Pi でファイアウォール（ufw など）を設定しても、Docker が開けたポートはその手前で通るので、防げません。Pi の上で確認するときは `curl http://localhost:8080/api/posts`、Mac から確認するときは `ssh -N -L 8080:localhost:8080 <ユーザー名>@<つなぎ先>` でつないで `http://localhost:8080` を開きます
- **Mac と E2E では動作しません**：cloudflared は compose の profile `public` を付けたときだけ動きます

## HTTPS の設定

何もしないと、`http://` で開いた人には暗号化されていないページが返ります。公衆の Wi-Fi などでは、途中で内容を書き換えられるおそれがあります。ドメインの **SSL/TLS** の **エッジ証明書** で、次のように設定します。

| 画面の項目 | 値 | 理由 |
|---|---|---|
| 常に HTTPS を使用 | オン | `http://` で来た人を `https://` へ転送する。Traefik と nginx は転送しないので、転送が繰り返されることはない |
| 最小 TLS バージョン | 1.2 | 古くて弱い 1.0 と 1.1 を断る |
| TLS 1.3 | オン | |
| HTTP Strict Transport Security (HSTS) | 12 か月、サブドメインにも適用、プリロードはオフ、No-Sniff はオフ | 下の説明 |
| 証明書の透明性の監視 | オン（任意） | 身に覚えのない証明書が発行されたら、メールで気付ける |

- **HSTS を 12 か月にする理由**：backend（Spring Security）は、HTTPS で届いた API の応答に、もともと 1 年でサブドメインも含む HSTS を付けています。画面は開くとすぐに API を読むので、サイトを開いたブラウザは、すでに 1 年分を覚えています。画面と API で約束をそろえるため、Cloudflare でも同じ値にしました。API の応答では、Cloudflare のヘッダーが backend のものを置き換え、1 つだけになります
- **プリロードはオンにしません**：ブラウザに最初から組み込んでもらう仕組みで、外すのに何か月もかかります
- **No-Sniff はオンにしません**：nginx と backend がすでに `X-Content-Type-Options: nosniff` を付けています
- **HSTS を入れたあとに、してはいけないこと**：Cloudflare の一時停止、DNS のレコードを「DNS のみ」にすること、ネームサーバーを Cloudflare から外すこと、HTTPS を HTTP へ転送すること。覚えたブラウザから、最大 1 年サイトに入れなくなります
- **触らないもの**：高度な証明書マネージャー（ACM）、Total TLS、暗号スイートは有料の機能で、要りません。「Universal SSL を無効にする」は押しません。押すと HTTPS で開けなくなります

## 外からの死活監視

Pi の電源が落ちる、家の回線が切れる、cloudflared が止まる、といったときは、Pi の中の Grafana も止まるか外に出られないので、ntfy の通知は届きません。そこで、外のサービス（UptimeRobot の無料プラン）から 5 分ごとに `https://<ドメイン>/api/posts` を開いてもらい、開けなければメールで通知してもらいます。記事の API を選ぶのは、トンネル、Traefik、backend、DB までまとめて確認できるからです。Access で守っていないので、外から開けます。

## 確認方法

公開したあと、次を確認しました。

| 確認したこと | やり方 | 結果 |
|---|---|---|
| 外から開ける | `curl` で `/` と `/api/posts` | どちらも 200 |
| 管理画面が守られている | `curl` で `/api/admin/posts` と、`POST /api/login` | どちらも 302 で、Access のログイン画面へ回される |
| Access を通って管理画面に入れる | スマホのモバイル回線で `/admin` を開き、メールの数字、サイトのパスワードの順に入れる | 管理画面に入れた |
| HTTP は HTTPS へ転送される | `curl -sI http://<ドメイン>/` | 301 で `https://` へ |
| HSTS が 1 つだけ付く | `curl -sI` で `/` と `/api/posts` の `strict-transport-security` を見る | どちらも `max-age=31536000; includeSubDomains` が 1 つ |
| TLS 1.1 は断られる | `openssl s_client -connect <ドメイン>:443 -servername <ドメイン> -tls1_1` | `alert number 70`（プロトコルのバージョンが合わない）で、つながらない |
| ログインの回数制限は、読者ごとに数える | Mac（家の回線）でログインを 6 回間違えた直後に、スマホ（モバイル回線）で 1 回間違える | Mac は 6 回目で 429、スマホは通常の「違います」のエラー。cloudflared が読者の IP アドレスを `X-Forwarded-For` で渡し、Traefik がそれで数えている |
| Pi が外から見えなくなったら通知が届く | Pi で `docker compose stop cloudflared`、数分後に `start` | UptimeRobot から、止めたときと戻したときに、それぞれメールが届いた |
