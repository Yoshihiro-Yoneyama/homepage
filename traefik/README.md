# traefik

Pi の中で最初にリクエストを受けるリバースプロキシです。手前の cloudflared から届いたリクエストのうち、`/api/` を 2 台の backend に振り分け、それ以外を web（nginx）に渡します。ロードバランサー（AWS の ALB のようなもの）の役割を、学ぶために置いています。

```mermaid
flowchart LR
  client["cloudflared<br/>（Cloudflare Tunnel）"]
  traefik["Traefik（:80）"]
  login["/api/login<br/>429 の本文の差し替え → 回数制限<br/>→ 本文の大きさの上限（1MiB）→ やり直し"]
  api["/api/<br/>本文の大きさの上限（1MiB）→ やり直し"]
  image["POST /api/admin/images<br/>本文の大きさの上限（11MiB）→ やり直し"]
  web["web（nginx）<br/>画面と画像を配る"]
  subgraph backend["backend（2 秒ごとにヘルスチェック）"]
    a["backend-a"]
    b["backend-b"]
  end

  client --> traefik
  traefik -->|"優先度 100"| login
  traefik -->|"優先度 90"| image
  traefik -->|"優先度 50"| api
  traefik -->|"それ以外（優先度 1）"| web
  login --> backend
  image --> backend
  api --> backend
  login -.->|"429 のとき /errors/429 の本文を取る"| web
```

## 設定

| ファイル | 内容 |
|---|---|
| `traefik.yml` | 起動時の設定。リクエストを受けるポート（80）、信頼する手前の中継、設定ファイルの場所、`ping`、Prometheus がメトリクスを読むポート（8082。Pi の外には出さない） |
| `dynamic.yml` | 振り分けの規則（ルーター）、振り分け先（サービス）、途中の処理（ミドルウェア） |
| `access-log/rotate.sh` | アクセスログを日ごとに分け、30 日を過ぎたものを消す |

- **backend の台は設定ファイルに書きます**：`backend-a` と `backend-b` の 2 台です。Docker から自動で見つける方法もありますが、そのためには Traefik に Docker のソケットを渡す必要があります。ソケットを渡すと、Traefik が乗っ取られたときに Pi 全体を操作されるおそれがあるので、台の数を固定にして、ソケットを渡さない形にしました
- **ポートは Pi の中だけに出します**：家の中のほかの機械から Traefik を開けると、Cloudflare を通らずにサイトに届きます。管理画面の Access も通りません。そこで compose で、ポートを `127.0.0.1:8080` だけに出しています（`HTTP_PORT` で変えられます）。Pi の外から確認する方法は [docs/cloudflare.md](../docs/cloudflare.md) の「トンネル」にあります
- **ダッシュボードは出しません**：振り分けの状態が見える画面ですが、外に出すと構成が知られるので、有効にしていません
- **Traefik のコンテナは最小の権限で動かします**：ファイルシステムは読み取り専用（`read_only`）で、Linux の特権（capability）はすべて外し、権限の昇格も禁止します。ただし `/tmp` だけは、メモリーの上に 64MB の書ける場所（tmpfs）を置きます。理由は「本文の大きさの上限」にあります

## 振り分けの規則

| ルーター | 規則 | 優先度 | 行き先と途中の処理 |
|---|---|---|---|
| `login` | `Path(`/api/login`)` | 100 | backend。429 の本文の差し替え、回数制限、本文の大きさの上限（1MiB）、つながらなかったときのやり直し |
| `image-upload` | `Method(`POST`) && Path(`/api/admin/images`)` | 90 | backend。本文の大きさの上限（11MiB）、つながらなかったときのやり直し |
| `api` | `PathPrefix(`/api/`)` | 50 | backend。本文の大きさの上限（1MiB）、つながらなかったときのやり直し |
| `web` | `PathPrefix(`/`)` | 1 | web |

- **優先度は数字で書きます**：Traefik は優先度を書かないと、規則の文字列が長いほうを優先します。`Path(`/api/login`)`（18 文字）より `PathPrefix(`/api/`)`（19 文字）のほうが長いので、書かないとログインも `api` のほうに流れ、回数制限が効きません
- **ミドルウェアは書いた順に、外側から内側へ重なります**：429 の本文を差し替える処理（`errors`）は、回数制限より前（外側）に書きます。後ろに書くと、回数制限が返した 429 を差し替えられません

## 本文の大きさの上限

Traefik は、本文を最後まで受け取ってから backend に渡し、上限を超えた本文には 413 を返します（`buffering`）。上限は画像のアップロードとそれ以外の API で分けています。

| ミドルウェア | 使うルーター | 上限 | 本文を置く場所 |
|---|---|---|---|
| `image-body-limit` | `image-upload` | 11MiB（backend の multipart の上限と同じ） | 1MiB まではメモリー、それを超えると `/tmp` |
| `api-body-limit` | `login`、`api` | 1MiB | メモリーだけ |

- **画像のアップロードだけを 11MiB にします**：Traefik は、ログインを確かめる前に本文を受け取ります。すべての API を 11MiB にすると、ログインしていない誰でも、公開の `/api/posts` に大きな本文をゆっくり同時に送り、`/tmp` を埋められます。埋まっているあいだは、写真のアップロードが 500 になります。画像のほかに大きな本文を受ける API はありません。記事の本文は 10 万文字までなので、JSON にしても 1MiB に届きません
- **1MiB の上限では `/tmp` を埋められません**：`buffering` は、本文をメモリーに置き、1MiB（`memRequestBodyBytes`）に達すると `/tmp` に書き出します。上限も 1MiB にしているので、1MiB を超える本文は、書き出す前に 413 になります。ちょうど 1MiB の本文だけは、最後の 1 バイトのときに `/tmp` へ書き出します。それでも、1 本あたりわずかなので、ちょうど 1MiB の本文をゆっくり 70 本送っても、`/tmp` の使用量は 0 のままでした
- **`/tmp` の 64MB**：読み取り専用のコンテナで `/tmp` がないと、1MiB を超える画像のアップロードが 500 になります。本文のうち最初の 1MiB はメモリーに置くので、`/tmp` に書くのは 1 本あたり 10MiB までです。64MB あれば、上限に近い本文を同時に 6 本まで受けられます。`/tmp` が足りなくなったリクエストは 500 になります
- **Traefik のメモリーは 64MB では収まりません**：`/tmp` の 64MB とは別に、リクエストごとに、本文のうち 1MiB までと、応答のうち 1MiB までをメモリーに置きます。同時のリクエストが多いほど、メモリーを使います
- **画像のアップロードの `/tmp` は、まだ埋められます**：`/api/admin/images` に届く人は、ログインしていなくても、11MiB の本文をゆっくり同時に送り続けて `/tmp` を埋められます。そのあいだ、写真のアップロードは 500 になります。ほかの API と画面は `/tmp` を使わないので影響を受けません。公開した構成では、`/api/admin` を Cloudflare の Access で守っているので（[docs/cloudflare.md](../docs/cloudflare.md) の「管理画面を守る（Access）」）、届くのは Access を通った人と、Pi の中からつなげる人です。また、Traefik は 1 本のリクエストを 60 秒までしか読み続けないので（`readTimeout` の既定）、送り続けないと `/tmp` は空きます

## backend の 2 台とヘルスチェック

- Traefik は各 backend の `/actuator/health` を 2 秒ごとに確認し、答えない台にはリクエストを送りません
- つながらなかったリクエスト（台が止まったばかりで、まだヘルスチェックで外れていないとき）は、やり直します（`retry`）。`attempts: 2` は最初の 1 回を含めた回数なので、やり直しは 1 回です。行き先は順番に回すので、ほかのリクエストが間に入ると、やり直しも同じ台に当たることがあります。やり直すのは、backend に届かなかったリクエストだけです
- **接続を待つのは 2 秒までです**（`serversTransports` の `dialTimeout: 2s`）：backend のコンテナが突然落ちると（止める合図を受けずに止まったとき）、落ちた台への接続が断られずに応答のないまま待たされることがあります。Traefik の既定では 30 秒待ってから諦めます。そのため、ヘルスチェックで外れるまでの数秒にその台へ送られたリクエストは、30 秒たってから 504 になるか、やり直しで 200 になっても 30 秒かかります。2 秒にすると、2 秒で諦めて、やり直しが backend-a に届きます。Mac（Docker Desktop）で、リクエストを送り続けながら backend-b を `docker kill` で止める確認を 6 回ずつ行いました。いちばん遅いリクエストは既定では毎回 30.1 秒、2 秒にすると 2.2 秒以内でした。失敗したリクエスト（502 と 504）の数は、どちらも 1 回あたり 3〜6 件で変わりません。Pi では確かめていません
- **2 秒で足りる理由**：待つのは TCP の接続ができるまでで、backend が答えを返すまでではありません。同じ Pi の中のコンテナへの接続にかかる時間は、ふつう 1 ミリ秒未満です。起動中の backend は、ポートを開く前は接続をすぐに断るので、この上限には関わりません。ヘルスチェックの `timeout`（2 秒）とも同じ長さです
- 2 台にしても問題ない理由は、[backend/README.md](../backend/README.md) の「動かすときの設定」にあります

## 1 台ずつの入れ替え（ローリングアップデート）

`scripts/rolling-update.sh` で行います。

```mermaid
sequenceDiagram
  participant S as rolling-update.sh
  participant T as Traefik
  participant A as backend-a
  participant B as backend-b

  S->>S: 動いているイメージに homepage-backend:previous と名前を付ける
  S->>S: イメージをビルドし、マイグレーションを流す
  S->>A: 再作成する（止める合図）
  A-->>T: ヘルスチェックに「準備中」（503）と答える。5 秒はリクエストも受ける
  T->>T: backend-a を振り分け先から外す
  Note over T,B: その間のリクエストは、すべて backend-b が受ける
  A->>A: 処理中のリクエストを終えて止まり、新しいイメージで起動する
  A-->>T: healthy（200）
  S->>S: healthy を確認し、6 秒待つ
  T->>T: backend-a を振り分け先に戻す
  S->>B: 同じことをする（今度は backend-a が受ける）
  alt 新しい backend が healthy にならない
    S->>S: homepage-backend の名前を previous のイメージに戻す
    S->>B: 止まっている台から、前のイメージで再作成する
    S->>A: 次に、入れ替え済みの台を戻す
    Note over S: 失敗として終わる。マイグレーションは戻らない
  end
```

- **healthy を待つのは最大 300 秒です**（`--wait-timeout`）：リードモデルの版を上げたときは、新しい版を作り終えるまで healthy になりません（[backend/docs/design.md](../backend/docs/design.md) の「リードモデルの再構築」）。起動に失敗した台は、Docker のヘルスチェックが 4 分半で unhealthy にするので、通常はそこで失敗と分かります（[backend/README.md](../backend/README.md) の「動かすときの設定」）。300 秒はそれでも決着しないときの上限です
- **6 秒待つのは、ヘルスチェックの間隔（2 秒）の 3 倍です**：Traefik が新しい台を振り分け先に戻すのを待ってから、次の台を止めます
- **`--force-recreate` で、必ず再作成します**：イメージが変わっていないと、Compose はコンテナを再作成しません。付けないと、入れ替えたつもりで何もしていないことがあります
- **backend は止める前に、振り分け先から外れます**：止める合図を受けると、ヘルスチェックに「準備中」（503）と答えながら、5 秒だけリクエストを受け続けます。その間に Traefik がこの台を外し、そのあとで backend は処理中のリクエストを終えてから止まります。時間の決め方は [backend/README.md](../backend/README.md) の「動かすときの設定」にあります
- **外れるのを待たないと、502 になります**：Traefik が気付くまでの最大 2 秒は、止まった台にもリクエストを送ります。やり直しも同じ台に当たることがあるので（「backend の 2 台とヘルスチェック」）、やり直しだけでは防げません。リクエストを 1 本ずつ送る確認では、この失敗は起こりません
- **マイグレーションは、動いている DB にそのまま流します**（`--no-deps`）：`docker compose run` は、何も付けないと、依存先の DB の設定が compose のファイルと違うときに、DB を再作成します。たとえば DB のヘルスチェックの間隔を変えたあとに入れ替えると、DB を再作成するあいだ、サイトが止まります。`--no-deps` を付ければ、DB には触りません。DB が止まっているときは、マイグレーションがしばらくつなぎ直したあとで失敗し、backend は入れ替えません
- **web と traefik は入れ替えません**：1 台ずつなので、変えたときは `docker compose up -d --no-deps --build web traefik` で再作成します。数秒だけ、画面や API が止まります。`--no-deps` を付けないと、Compose が依存先の backend まで再作成することがあります

### 失敗したら自動で前のイメージに戻す

新しい backend が healthy にならなければ、`scripts/rolling-update.sh` は入れ替えた台を `homepage-backend:previous` のイメージで再作成し、失敗で終わります。

- **止まっている台から戻します**：`backend-b` で失敗したときは、`backend-a` はもう新しいイメージでリクエストを受けています。先に `backend-a` を戻すと、その間は 2 台とも止まります。そこで、失敗した `backend-b` を先に戻し、healthy になってから `backend-a` を戻します
- **前のイメージに名前を付ける理由**：ビルドすると、`homepage-backend` の名前は新しいイメージに移ります。前のイメージは名前のないイメージになり、`docker image prune` で削除されるおそれがあります。名前を付けておけば削除されず、戻すときにもその名前で指定できます。名前は `homepage-backend` ではなく、動いているコンテナのイメージから付けます。ビルドだけして入れ替えていないイメージを、前のイメージと取り違えないためです
- **イメージの名前は Compose のプロジェクト名から作ります**（`image: ${COMPOSE_PROJECT_NAME}-backend`）：Pi のリポジトリは `~/homepage` なので、名前は `homepage-backend` です。E2E（プロジェクト名 `homepage-e2e`）は `homepage-e2e-backend` を、復元の練習（`homepage-restore`）は `homepage-restore-backend` を作ります。名前が全部同じだと、Mac で E2E を流しただけで、開発用の `homepage-backend` と `:previous` が E2E のビルドに置き換わります。`rolling-update.sh` は、この名前を `docker compose config` の backend-a から読みます
- **戻ったあと**：`homepage-backend` の名前も前のイメージに戻すので、`docker compose up -d` を実行しても、壊れたイメージは使われません。ただし `--build` を付けると、壊れたコードからまたビルドします。原因を直してから、`scripts/rolling-update.sh` をやり直します

戻せないものがあります。

- **マイグレーション**：入れ替えの最初に流れるので、戻りません。Flyway の無料版には、マイグレーションを取り消す機能がありません。戻ったあとも、DB は新しい形のままです。入れ替えの途中も、古い backend が新しい形の DB を使います。そのため、マイグレーションは古い backend でも動く形にします。列を追加するときは、null を許すか、既定値を付けます。既定値のない `NOT NULL` の列を追加すると、古い backend の `INSERT` が失敗します。列を削除したり名前を変えたりするときは、「追加する → 新しい backend を出す → 古い列を削除する」の順にデプロイを分けます。追加した列が不要になったときも、取り消すのではなく、削除するマイグレーションを新しく追加します
- **新しい backend が書いたイベント**：イベントを読み込むとき、知らない項目があるとエラーにします（[backend/docs/design.md](../backend/docs/design.md) の「イベントストア」の「JSON の読み込み」）。新しい backend が新しい項目付きのイベントを書いたあとに戻すと、古い backend はそのイベントを読めず、プロジェクションが止まります。イベントに項目を追加するときは、デプロイを 2 回に分けます。1 回目で新しい項目を読める backend を出し、2 回目で書き始めます
- **リードモデル**：心配ありません。版を上げても、古い版のテーブルは次のデプロイまで残り、戻った backend はそれを使い続けます

## 回数制限と元の IP アドレス

- `/api/login` は、同じ IP アドレスから 1 分に 5 回まで（続けて 5 回までは待たずに通す）です。超えると 429 になり、本文は web の `/errors/429` が返す Problem Details（`code` は `TOO_MANY_REQUESTS`）に差し替わります
- **元の IP アドレス**：`X-Forwarded-For` を右から読み、家の中と Docker のネットワークの IP アドレス（`10.0.0.0/8`、`172.16.0.0/12`、`192.168.0.0/16`、`127.0.0.1`）を飛ばした最初の IP アドレスで数えます（`ipStrategy.excludedIPs`）
- **転送元のヘッダーを信頼する相手**：入口の `forwardedHeaders.trustedIPs` も同じ範囲にします。cloudflared のコンテナから届く `X-Forwarded-For` と `X-Forwarded-Proto` をそのまま受け取り、backend に渡します

## アクセスログ

読者の IP アドレスが入った、リクエストの記録です。攻撃を受けたときに、同じ相手が何を順に試したかを調べるために残します。IP アドレスは個人情報にあたるので、残す日数を 30 日に決め、過ぎたら自動で消します。日数と目的は、プライバシーのページで読者に伝えます。

```mermaid
flowchart LR
  traefik["Traefik<br/>1 リクエストを 1 行で書く"]
  current["access.log"]
  rotate["access-log のコンテナ<br/>1 分ごとに rotate.sh"]
  days["access-（日付）-（分けた時刻）.log"]
  traefik --> current --> rotate --> days
  rotate -.->|"30 日を過ぎたら消す"| days
```

- **IP アドレスを書く場所は、ここだけです**：Pi に届くリクエストは、画面も API も、すべて Traefik を通るので、ここで 1 回書けばそろいます。nginx、backend、cloudflared のログには書きません（cloudflared は `--loglevel debug` にするとヘッダーを書くので、本番では使いません）。それらは Docker のログに入り、日数ではなく大きさで入れ替わるためです
- **ファイルに書きます**：標準出力に書くと Docker のログに入り、日数で消せません。Loki にも入りません
- **日付は、リクエストの日（UTC）で分けます**：`access-log` のコンテナがしばらく止まっていても、古い行が新しい日のファイルに紛れて長く残ることはありません
- **アクセスがなくても消えます**：消すかどうかは、ファイルの名前の日付と今の日付だけで決めます。ボリューム（`access-logs`）に置くので、コンテナを再作成しても、記録は残り、期限も変わりません
- **大きさにも上限があります**：全体で約 200MB を超えたら、30 日より前でも古いものから消します。攻撃で大量のリクエストが来ても、SD カードを埋めないためです
- **ファイルを分ける瞬間の数行は、失われることがあります**：写してから空にするまでの、わずかなあいだに届いた分です。Traefik に開き直しの合図を送る方法なら失いませんが、別のコンテナの処理を操作する権限が要るので、採りませんでした
- **`access-log` が止まると、消えなくなります**：そのため、止まったら通知します。`access-log` のコンテナは、ログを回し終えるたびに、その時刻をボリューム（`access-log-status`）のファイルに書きます。node-exporter がこのファイルを読んでメトリクス（`access_log_rotated_timestamp_seconds`）にし、10 分を超えて更新がなければ、Grafana が「アクセスログを消せていない」を通知します（[monitoring/README.md](../monitoring/README.md) の「通知」）。`docker compose ps` の `healthy` も、同じファイルが 5 分以内に書かれたかで決まります
- **IP アドレスは `Cf-Connecting-Ip` だけを残します**：`ClientHost` には `X-Forwarded-For` がそのまま入り、読者が送った値や、読者の側のプロキシの内部アドレスまで残るためです
- **バックアップには入れません**：控えに残ると、30 日で消したことにならないためです

### 調べ方

Pi の `~/homepage` で実行します。1 行が 1 リクエストの JSON で、時刻は UTC です。

リクエストの多い IP アドレスを、上から 20 件並べます。ふだんと違う相手を見つけるためです。

```shell
docker compose exec -T access-log sh -c 'cat /var/log/traefik/access*.log' | grep -o '"request_Cf-Connecting-Ip":"[^"]*"' | sort | uniq -c | sort -rn | head -20
```

ログインに失敗したか、回数制限にかかった IP アドレスを数えます。ふだんは自分の打ち間違いだけです。ほかの相手が出たら、Cloudflare の Access を通り抜けて、パスワードを試されています。

```shell
docker compose exec -T access-log sh -c 'cat /var/log/traefik/access*.log' | grep '"RequestPath":"/api/login"' | grep -E '"DownstreamStatus":(401|429)' | grep -o '"request_Cf-Connecting-Ip":"[^"]*"' | sort | uniq -c | sort -rn
```

見つけた相手が何をしたかを、古い順に見ます。`<IP アドレス>` は置き換えます。

```shell
docker compose exec -T access-log sh -c 'cat /var/log/traefik/access-*.log /var/log/traefik/access.log' | grep -F '"request_Cf-Connecting-Ip":"<IP アドレス>"'
```

- **IP アドレスは `request_Cf-Connecting-Ip` を見ます**：Cloudflare が書く、つないできた相手の IP アドレスです。`X-Forwarded-For` は相手が偽の値を入れられるので、残していません
- **Access で止めたアクセスは、ここには出ません**：管理画面とログインの API は Cloudflare の Access が先に止めるので、Pi まで届きません。止めた記録は、Zero Trust の画面のログで見ます
- **Cloudflare の画面でも調べられます**：Security の分析の画面に、およそ 31 日分が残ります。ただし、間引いた記録です。相手を止めるときは、Cloudflare の規則でその IP アドレスを断ります

## 確認方法

CI の `scripts` が、日ごとに分けること、30 日で消すこと、大きさの上限（`access-log/rotate-test.sh`）と、本物の Traefik が IP アドレスをファイルにだけ書くこと、コンテナを再作成しても記録が残ることを確認します。


E2E が本物の構成で、回数制限の 429、元の IP アドレスの読み方（偽の `X-Forwarded-For` で回数を逃れられないこと）、本文の大きさの上限（1MiB を超える画像を受け、11MiB を超える本文を 413 で断ること）、入れ替えの間の一覧がすべて 200 であること、失敗したときに 2 台とも前のイメージに戻ることを確認します。手順と条件は [e2e/README.md](../e2e/README.md) の「確認すること」にあります。
