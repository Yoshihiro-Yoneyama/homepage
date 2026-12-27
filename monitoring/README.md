# monitoring

サイトの動作をメトリクスとログで集めて、グラフで見て、異常があればスマホに通知する仕組みです。Prometheus がメトリクスを、Loki がログを集め、Grafana が表示し、ntfy で通知します。Loki はログを調べるときだけ動かします。メトリクス、ログ、画面は Pi の中だけで扱い、外には出しません。

```mermaid
flowchart RL
  subgraph make["計測してメトリクスを出す"]
    backend["backend-a、backend-b<br/>Micrometer<br/>/actuator/prometheus"]
    traefik["Traefik<br/>組み込みの計測<br/>:8082"]
    node["node-exporter<br/>Pi の /proc と /sys を読む<br/>:9100"]
  end
  subgraph store["集めて貯める"]
    prometheus[("Prometheus<br/>30 秒ごとに取りに行き、<br/>7 日分を貯める")]
  end
  subgraph draw["問い合わせて描き、通知する"]
    grafana["Grafana<br/>PromQL で問い合わせて<br/>ダッシュボードに描く"]
  end
  mac["Mac のブラウザ"]
  ntfy["ntfy の公開サーバー<br/>（https://ntfy.sh）"]
  phone["スマホの ntfy のアプリ"]

  prometheus -->|"取りに行く"| backend
  prometheus -->|"取りに行く"| traefik
  prometheus -->|"取りに行く"| node
  grafana -->|"PromQL"| prometheus
  mac -->|"SSH のポート転送で<br/>127.0.0.1:3000"| grafana
  grafana -->|"通知の規則に当たったとき<br/>（プロジェクションの停止、<br/>backend 2 台の停止、監視の相手の停止、<br/>ディスクの空き不足、<br/>SD カードへの書き込みの多さ）"| ntfy
  ntfy --> phone
```

## メトリクスの出どころ

| 出すもの | 仕組み | 出すメトリクス |
|---|---|---|
| backend | Spring Boot に組み込まれた計測の部品（Micrometer）。`micrometer-registry-prometheus` で、Prometheus の形式で書き出す | HTTP のリクエストの件数と時間（パスとステータスごと）、JVM のメモリー |
| Traefik | Traefik に組み込まれた計測の機能 | 振り分けたリクエストの件数（行き先とステータスごと） |
| node-exporter | Linux が `/proc` と `/sys` に出している情報を読む | Pi の CPU、メモリー、ディスク、温度 |
| Prometheus 自身 | 取りに行けたかどうかを、相手ごとに `up`（1 か 0）として記録する | 相手が動いているか |

Prometheus は相手から送ってもらわず、自分から取りに行きます。相手が止まっていると取りに行けないので、止まったこと自体が `up` に表れます。

## グラフの計算

ダッシュボードのグラフは、Grafana が PromQL（Prometheus への問い合わせの言葉）で計算を頼み、その結果を描いています。

| グラフ | 計算 |
|---|---|
| 動いているか | `up` をそのまま表示する |
| リクエストの数、エラーの数 | 件数の増え方を、5 分ごとに 1 秒あたりへ直す（`rate`）。エラーはステータスが 4xx と 5xx のものだけ |
| 応答の時間（平均） | かかった時間の合計の増え方を、件数の増え方で割る |
| ディスクの空き | 空いている量を全体の量で割る |
| CPU の使用率 | 何もしていなかった時間の割合を、1 から引く |

## 設定

| ファイル | 内容 |
|---|---|
| `prometheus/prometheus.yml` | メトリクスを集める相手（backend 2 台、Traefik、node-exporter、Prometheus 自身）と間隔 |
| `grafana/provisioning/datasources/prometheus.yml`、`loki.yml` | Grafana から Prometheus と Loki を読む設定 |
| `loki/loki.yml` | ログの貯め方（ファイルに置き、7 日残す） |
| `alloy/config.alloy` | ログの集め方（どのファイルを読み、どの名前を付けて Loki に送るか） |
| `grafana/provisioning/dashboards/dashboards.yml` | ダッシュボードをファイルから読む設定 |
| `grafana/dashboards/homepage.json` | ダッシュボード「homepage」 |
| `grafana/provisioning/alerting/alert-rules.yml` | 通知の規則 |
| `grafana/provisioning/alerting/contact-points.yml` | 通知の届け先（ntfy）と文面 |
| `grafana/provisioning/alerting/notification-policies.yml` | 通知をまとめる間隔と、繰り返す間隔 |

- **ダッシュボードはファイルで管理します**：画面から変えても保存できない設定（`allowUiUpdates: false`）にしています。変えるときは `homepage.json` を直してコミットします。Grafana のデータ（ボリューム `grafana-data`）が削除されても、ダッシュボードは再作成できます
- **メトリクスは使い捨てです**：Prometheus のデータ（ボリューム `prometheus-data`）はバックアップしません。7 日か 1GB を超えた古いものから削除されます

## ダッシュボードで見られるもの

| 行 | パネル |
|---|---|
| サイト | backend-a、backend-b、Traefik が動いているか。ディスクの空き。Traefik が受けたリクエストの数（行き先とステータスごと）。API の応答の時間（平均と最大）。API の 4xx と 5xx の数。JVM のヒープ |
| Raspberry Pi | CPU とメモリーの使用率、温度、SD カードへの書き込み（直近 24 時間と、直近 6 日の 1 日あたりの平均） |
| ログ | backend の WARN と ERROR のログ。ふだんは出ないので、空なのが正常。Loki を止めているあいだは表示されない |

温度は Pi の温度センサー（`node_thermal_zone_temp`）から読みます。

SD カード（`mmcblk0`）への書き込みは 2 つのパネルで見ます。

| パネル | 使い道 | 色 |
|---|---|---|
| 直近 24 時間の合計 | デプロイのビルドのような、1 回きりの書き込みを見つける | 1GB を超えると黄色、2GB を超えると赤 |
| 1 日あたりの平均（直近 6 日） | SD カードの寿命に効く、ふだんの量を見る。通知もこの値で判断する | 1.2GB を超えると黄色、1.5GB を超えると赤 |

- **平均は 7 日ではなく 6 日でとります**：Prometheus はメトリクスを 7 日分だけ残します。7 日の幅では、いちばん古い部分が削除されかけていて、値が少なめに出ることがあるためです

Mac で動かしたときは、仮想マシンに温度センサーも SD カードもないので、どちらも空になります。

## 通知

| 規則 | 条件 | 通知するまで |
|---|---|---|
| プロジェクションが止まった | `homepage_projection_halted` が 1 | 1 分続いたら |
| backend が 2 台とも止まった | `up{job="backend"}` の合計が 0。メトリクスがまったく取れないときも通知する | 1 分続いたら |
| 監視の相手が止まった | backend 以外の相手（Traefik、node-exporter、Prometheus 自身）の `up` が 0。相手ごとに通知し、題名と本文にどの相手かを書く | 1 分続いたら |
| アクセスログを消せていない | `access-log` のコンテナが最後にログを回し終えてから 10 分を超えた。値がまったく取れないときも通知する | 1 分続いたら |
| ディスクの空きが少ない | ルート（`/`）の空きが 10% 未満 | 5 分続いたら |
| SD カードへの書き込みが多い | 直近 6 日の 1 日あたりの平均が 1.5GB を超えた。デプロイのビルドのような 1 回きりの書き込みでは通知しない | 1 時間続いたら |

- **届け先は ntfy の公開サーバー（`https://ntfy.sh`）です**：Grafana がこのサーバーの決まったトピックに送り、スマホの ntfy のアプリがそのトピックを購読して受け取ります。題名は「異常：規則の名前」か「回復：規則の名前」、本文は何が起きたかと、することの 1 行です
- **通知の間隔**：同じ規則の通知は（「監視の相手が止まった」は相手ごとに）5 分ごとにまとめて送り、異常が続くあいだは 4 時間ごとに送り直します。回復の通知もこの 5 分の区切りで届くので、直してから届くまで最大 5 分ほどかかります
- **値が取れないあいだ、ディスクと SD カードの規則は前の状態のままです**：node-exporter が止まると、2 つの規則の値が取れなくなります。そのあいだは直前の状態を保ちます（`noDataState: KeepLast`）。「異常なし」にすると、通知していた異常が、直っていないのに「回復」として届くためです。node-exporter が止まったことは、「監視の相手が止まった」で届きます
- **DB と web が止まっても、この通知は届きません**：DB が止まっても、backend のメトリクスは取れ続け、プロジェクションの値も変わらないので、どの規則にも当たりません。`/api/posts` は 503 を返すので、外からの UptimeRobot が通知します。web（nginx）はメトリクスを出していないので、止まっても、ここでも UptimeRobot でも通知されません
- **プロジェクションが止まっているかのメトリクスは、backend が出します**：backend は、チェックポイントの行が止まった状態かを 30 秒ごとに DB で確かめて覚えておき、Prometheus が読みに来たときはその値を返します（`PostProjectionMetrics`）。読みに来られるたびに DB へ問い合わせる作りにすると、DB が止まっているあいだは、DB の接続を待つ時間（既定で 30 秒）が Prometheus の取得の時間切れ（10 秒）より長いので、取得に失敗します。そうなると、backend は動いているのに「backend が 2 台とも止まった」が届きます。DB に問い合わせられないあいだは、前の値を出し続けます。止まったことを書き込む先も DB なので、DB が止まっているあいだにこの値が変わることはありません
- **Pi ごと止まったときは、この通知は届きません**：Grafana も Pi の上で動いているためです。そのときは、外から 5 分ごとに `/api/posts` を開いている UptimeRobot がメールで通知します（[docs/cloudflare.md](../docs/cloudflare.md) の「外からの死活監視」）。毎晩のバックアップが動かなかったときは、Healthchecks.io からもメールが届きます
- **届け先を変えるとき**：`contact-points.yml` だけを書き換えます。規則は届け先の名前（`ntfy`）を指しているだけなので、Discord やメールに替えても、規則には手を入れずに済みます

## ログ

```mermaid
flowchart LR
  containers["各コンテナのログのファイル<br/>/var/lib/docker/containers<br/>（10MB × 3 まで）"]
  alloy["Alloy<br/>プロジェクトとサービスの<br/>名前を付ける"]
  loki[("Loki<br/>7 日分を貯める")]
  grafana["Grafana"]

  containers -->|"読み取り専用で読む"| alloy
  alloy -->|"送る"| loki
  loki -->|"LogQL で探す"| grafana
```

- **Loki と Alloy はふだん止めておきます**：動かしたままにすると、Pi の SD カードへの書き込みが 1 日 0.7GB ほど増えました。サイト全体で測ると、1 日 1.1GB だったものが 1.8GB になります。SD カードを長く持たせるため、compose の profile `logs` を付けたときだけ動くようにしています。ログそのものは Docker が残しているので、ふだんは `docker compose logs backend-a` のように読みます。Grafana で探したいときだけ、次のように起動し、調べ終わったらコンテナごと消します（ボリュームの中身は残ります）

  ```shell
  docker compose --profile logs up -d loki alloy
  docker compose rm -sf loki alloy
  ```

- **止めていたあいだのログも、起動すると入ります**：Alloy はどこまで読んだかをボリュームに覚えていて、起動するとその続きから読みます。ただし、読むのは各コンテナが今書き込んでいるログのファイル（10MB まで）だけです。止めているあいだにファイルが替わると、替わる前の分は Loki に入りません。その分は `docker compose logs` で読めます
- **止めていても、通知には影響しません**：ntfy の通知はすべて Prometheus のメトリクスで判断しています
- **ログの大きさに上限を付けます**：Docker のログは何もしないと増え続けて SD カードを埋めます。compose で、どのコンテナも 10MB のファイルを 3 つまで（`max-size`、`max-file`）にしています
- **ログにプロジェクトとサービスの名前を付けます**：compose のログの設定（`labels`）で、Docker がログの 1 行ごとに、compose のプロジェクトとサービスの名前を書き込みます。Alloy はこれを読んで、`project` と `service` という名前を付けて Loki に送ります。名前の付いていないログ（このサイトのものではないコンテナのログ）は捨てます
- **Docker のソケットは使いません。ただし、全コンテナの設定は読めます**：Alloy はコンテナの一覧を Docker に問い合わせず、`/var/lib/docker/containers` を読み取り専用で読みます。Traefik と同じく、乗っ取られたときに Pi 全体を操作されないようにするためです。ただし、このフォルダーにはログのファイルのほかに各コンテナの設定のファイル（`config.v2.json`）もあり、そこには環境変数が平文で入っています。DB のパスワード、Grafana の管理者のパスワード、ntfy のトピック、Cloudflare Tunnel のトークンも含まれます。ログも設定も root だけが読めるファイルなので、ログを読むために root で動かす Alloy は、設定も読めます。フォルダーの名前はコンテナの ID で、コンテナを作り直すたびに替わるので、ログのファイルだけを選んで渡すこともできません。Loki と Alloy をふだん止めておくのは、SD カードのためだけでなく、このためでもあります。Linux の特権（capability）はすべて外し、ファイルシステムも読み取り専用にしています。自分の記録（どこまで読んだか）はボリューム `alloy-data` に置きます
- **ここに集まるログに、読者の IP アドレスは入りません**：IP アドレスの入ったアクセスログは、Traefik が別のファイルに書き、30 日で消します（[traefik/README.md](../traefik/README.md) の「アクセスログ」）。Loki はふだん止めていて、止まっているあいだは期限が来ても消さないので、送りません
- **ログは 7 日残します**：Loki のデータ（ボリューム `loki-data`）もバックアップしません。7 日より古いログは受け付けないので、入れたばかりのときは、古いログを断ったという記録が Alloy に少し出ます。害はありません
- **DB のログ**：DB のコンテナは `deploy.sh` では再作成しないので、ログの設定を変えたあとも、再作成するまでは前の設定のままです。名前が付かないので、Loki には届きません。DB のログも集めたいときは、`docker compose up -d --no-deps db` で再作成します（その間、サイトは止まります）

Loki を起動したあと、Grafana の左のメニューの Explore で、データソースに Loki を選んで探せます。

| 探したいもの | LogQL |
|---|---|
| backend-a のログ | `{service="backend-a"}` |
| 2 台の backend の ERROR | `{service=~"backend-.*"} \|~ " ERROR "` |
| web（nginx）のアクセスで 404 になったもの | `{service="web"} \|= "\" 404 "` |

## 開き方

Grafana は Pi の `127.0.0.1:3000` だけで待ち受けます。Mac から SSH のポート転送でつなぎます。

```shell
ssh -N -L 3000:localhost:3000 <ユーザー名>@<つなぎ先>
```

つないだまま、Mac のブラウザで `http://localhost:3000` を開き、ユーザー名 `admin` と、`.env` の `GRAFANA_ADMIN_PASSWORD` でログインします。

## 安全のために

- **メトリクスを読む URL は、Pi の外から届きません**：backend の `/actuator/prometheus` と Traefik の `:8082` は、Pi の外に出していません。Traefik は `/api/` だけを backend に渡します。backend の Actuator は、`health` と `prometheus` だけを出します
- **同じ Docker のネットワークのコンテナからは、監視の中身を読めます**：compose のサービスはすべて同じネットワークにつながっていて、監視のポートは相手を選びません。web、backend、cloudflared のどれかが乗っ取られると、Prometheus の API ですべてのメトリクスを読まれます。node-exporter、Traefik の `:8082`、backend の `/actuator/prometheus` も直接読まれます。Loki が動いているあいだは、このサイトの全コンテナのログを読まれ、偽のログを書き込まれます。Prometheus の管理の API は既定で無効なので、データの削除や設定の変更はできません。メトリクスに秘密の値を入れないことと、Loki をふだん止めておくことで、被害を抑えます
- **Grafana は Pi の外から開けません**：ポートは `127.0.0.1` だけに出します。ログインしないと何も見えず（`GF_AUTH_ANONYMOUS_ENABLED: false`）、新しいユーザーも作れません
- **Grafana のパスワードがなければ起動しません**：`.env` に `GRAFANA_ADMIN_PASSWORD` がないと、Grafana は既定のパスワード（`admin`）で起動してしまいます。それを防ぐため、値が空なら起動を止めます。ほかのサービスは、値がなくても動きます。Pi で毎晩動くバックアップのスクリプトも `docker compose` を使うので、値がないだけで全部が止まらないようにしています
- **パスワードは最初に起動したときだけ使われます**：あとから `.env` の値を変えても、Grafana のパスワードは変わりません。変えるときは `docker compose exec grafana grafana cli admin reset-admin-password <新しいパスワード>` を実行します
- **ntfy のトピックの名前は秘密の値です**：名前を知っている人は誰でも、そのトピックを読み書きできます。推測されない長いランダムな名前にして `.env` の `NTFY_TOPIC` に置き、Git には入れません。値がなければ、Grafana は起動しません
- **通知の文面には、事実だけを書きます**：通知は ntfy の公開サーバーを通り、運営者から見えます。文面は規則の名前と 1 行の説明だけにし、記事の内容やエラーの詳細は入れません
- **外への送信を止めます**：Grafana の利用状況の報告、更新の確認、ニュースの読み込みを切っています
- **コンテナの権限を絞ります**：どのコンテナも Linux の特権（capability）を外し、権限の昇格を禁止します。Prometheus と node-exporter は、ファイルシステムも読み取り専用です。node-exporter は Pi の `/proc`、`/sys`、`/` を読み取り専用で読みます

## 確認方法

E2E が立ち上げたあとにメトリクスの集め方、Grafana のログインと通知の規則、Loki に集まったログ、ntfy への通知を確認します。確認することの一覧は [e2e/README.md](../e2e/README.md) の「確認すること」にあります。backend の Actuator の出し方は、`ActuatorEndpointsTests` が確認します。
