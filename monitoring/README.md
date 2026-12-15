# monitoring

サイトの動きを数字とログで集めて、グラフで見て、おかしければスマホに知らせる仕組みです。Prometheus が数字を、Loki がログを集め、Grafana が表示し、ntfy で知らせます。Loki はログを調べるときだけ動かします。数字、ログ、画面は Pi の中だけで扱い、外には出しません。

```mermaid
flowchart RL
  subgraph make["計測して数字を出す"]
    backend["backend-a、backend-b<br/>Micrometer<br/>/actuator/prometheus"]
    traefik["Traefik<br/>組み込みの計測<br/>:8082"]
    node["node-exporter<br/>Pi の /proc と /sys を読む<br/>:9100"]
  end
  subgraph store["集めて貯める"]
    prometheus[("Prometheus<br/>30 秒ごとに取りに行き、<br/>7 日分を貯める")]
  end
  subgraph draw["問い合わせて描き、知らせる"]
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
  grafana -->|"知らせの規則に当たったとき<br/>（プロジェクションの停止、<br/>backend 2 台の停止、ディスクの空き不足、<br/>SD カードへの書き込みの多さ）"| ntfy
  ntfy --> phone
```

## 数字の出どころ

| 出すもの | 仕組み | 出す数字 |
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

| ファイル | 中身 |
|---|---|
| `prometheus/prometheus.yml` | 数字を集める相手（backend 2 台、Traefik、node-exporter、Prometheus 自身）と間隔 |
| `grafana/provisioning/datasources/prometheus.yml`、`loki.yml` | Grafana から Prometheus と Loki を読む設定 |
| `loki/loki.yml` | ログの貯め方（ファイルに置き、7 日残す） |
| `alloy/config.alloy` | ログの集め方（どのファイルを読み、どの名前を付けて Loki に送るか） |
| `grafana/provisioning/dashboards/dashboards.yml` | ダッシュボードをファイルから読む設定 |
| `grafana/dashboards/homepage.json` | ダッシュボード「homepage」 |
| `grafana/provisioning/alerting/alert-rules.yml` | 知らせの規則 |
| `grafana/provisioning/alerting/contact-points.yml` | 知らせの届け先（ntfy）と文面 |
| `grafana/provisioning/alerting/notification-policies.yml` | 知らせをまとめる間隔と、繰り返す間隔 |

- **ダッシュボードはファイルで管理します**：画面から変えても保存できない設定（`allowUiUpdates: false`）にしています。変えるときは `homepage.json` を直してコミットします。Grafana のデータ（ボリューム `grafana-data`）が消えても、ダッシュボードは作り直せます
- **数字は使い捨てです**：Prometheus のデータ（ボリューム `prometheus-data`）はバックアップしません。7 日か 1GB を超えた古いものから消えます

## ダッシュボードで見られるもの

| 行 | パネル |
|---|---|
| サイト | backend-a、backend-b、Traefik が動いているか。ディスクの空き。Traefik が受けたリクエストの数（行き先とステータスごと）。API の応答の時間（平均と最大）。API の 4xx と 5xx の数。JVM のヒープ |
| Raspberry Pi | CPU とメモリーの使用率、温度、SD カードへの書き込み（直近 24 時間） |
| ログ | backend の WARN と ERROR のログ。ふだんは出ないので、空なのが正常。Loki を止めているあいだは表示されない |

温度は Pi の温度センサー（`node_thermal_zone_temp`）から読みます。SD カードへの書き込みは Pi の SD カード（`mmcblk0`）に書いた量を、直近 24 時間で足したものです。1GB を超えると黄色、2GB を超えると赤になります。Mac で動かしたときは、仮想マシンに温度センサーも SD カードもないので、どちらも空になります。

## 知らせ

| 規則 | 条件 | 知らせるまで |
|---|---|---|
| プロジェクションが止まった | `homepage_projection_halted` が 1 | 1 分続いたら |
| backend が 2 台とも止まった | `up{job="backend"}` の合計が 0。数字がまったく取れないときも知らせる | 1 分続いたら |
| ディスクの空きが少ない | ルート（`/`）の空きが 10% 未満 | 5 分続いたら |
| SD カードへの書き込みが多い | 直近 24 時間の書き込みが 2GB を超えた | 1 時間続いたら |

- **届け先は ntfy の公開サーバー（`https://ntfy.sh`）です**：Grafana がこのサーバーの決まったトピックに送り、スマホの ntfy のアプリがそのトピックを購読して受け取ります。題名は「異常：規則の名前」か「回復：規則の名前」、本文は何が起きたかと、することの 1 行です
- **知らせの間隔**：同じ規則の知らせは 5 分ごとにまとめて送り、異常が続くあいだは 4 時間ごとに送り直します。回復の知らせもこの 5 分の区切りで届くので、直してから届くまで最大 5 分ほどかかります
- **プロジェクションが止まっているかの数字は、backend が出します**：`homepage_projection_halted` は、数字を読みに来られるたびに、チェックポイントの行が止まった状態かを DB で確かめます（`PostProjectionMetrics`）
- **Pi ごと止まったときは、この知らせは届きません**：Grafana も Pi の上で動いているためです。そのときは、毎晩のバックアップが Healthchecks.io に知らせないので、Healthchecks.io からメールが届きます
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

- **Loki と Alloy はふだん止めておきます**：動かしたままにすると、Pi の SD カードへの書き込みが 1 日 0.7GB ほど増えました。サイト全体で測ると、1 日 1.1GB だったものが 1.8GB になります。SD カードを長く持たせるため、compose の profile `logs` を付けたときだけ動くようにしています。ログそのものは Docker が残しているので、ふだんは `docker compose logs backend-a` のように読みます。Grafana で探したいときだけ、次のように起動し、調べ終わったら止めます

  ```shell
  docker compose --profile logs up -d loki alloy
  docker compose stop loki alloy
  ```

- **止めていたあいだのログも、起動すると入ります**：Alloy はどこまで読んだかをボリュームに覚えていて、起動するとその続きから読みます。ただし、読むのは各コンテナが今書き込んでいるログのファイル（10MB まで）だけです。止めているあいだにファイルが替わると、替わる前の分は Loki に入りません。その分は `docker compose logs` で読めます。7 日より古いログは、Loki が受け付けません
- **止めていても、知らせには影響しません**：ntfy の知らせはすべて Prometheus の数字で判断しています
- **ログの大きさに上限を付けます**：Docker のログは何もしないと増え続けて SD カードを埋めます。compose で、どのコンテナも 10MB のファイルを 3 つまで（`max-size`、`max-file`）にしています
- **ログにプロジェクトとサービスの名前を付けます**：compose のログの設定（`labels`）で、Docker がログの 1 行ごとに、compose のプロジェクトとサービスの名前を書き込みます。Alloy はこれを読んで、`project` と `service` という名前を付けて Loki に送ります。名前の付いていないログ（このサイトのものではないコンテナのログ）は捨てます
- **Docker のソケットは使いません**：Alloy はコンテナの一覧を Docker に問い合わせず、ログのファイルを読み取り専用で読むだけです。Traefik と同じく、乗っ取られたときに Pi 全体を操作されないようにするためです。ファイルは root の持ち物なので、Alloy は root で動かしますが、Linux の特権（capability）はすべて外し、ファイルシステムも読み取り専用にしています。自分の記録（どこまで読んだか）はボリューム `alloy-data` に置きます
- **ログは 7 日残します**：Loki のデータ（ボリューム `loki-data`）もバックアップしません。古すぎるログは受け付けないので、入れたばかりのときは、古いログを断ったという記録が Alloy に少し出ます。害はありません
- **DB のログ**：DB のコンテナは `deploy.sh` では作り直さないので、ログの設定を変えたあとも、作り直すまでは前の設定のままです。名前が付かないので、Loki には届きません。DB のログも集めたいときは、`docker compose up -d --no-deps db` で作り直します（その間、サイトは止まります）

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

- **数字を読む URL は、外から届きません**：backend の `/actuator/prometheus` と Traefik の `:8082` は、Docker の中のネットワークからだけ読めます。Traefik は `/api/` だけを backend に渡し、`:8082` は Pi の外に出していません。backend の Actuator は、`health` と `prometheus` だけを出します
- **Grafana は Pi の外から開けません**：ポートは `127.0.0.1` だけに出します。ログインしないと何も見えず（`GF_AUTH_ANONYMOUS_ENABLED: false`）、新しいユーザーも作れません
- **Grafana のパスワードがなければ起動しません**：`.env` に `GRAFANA_ADMIN_PASSWORD` がないと、Grafana は既定のパスワード（`admin`）で起動してしまいます。それを防ぐため、値が空なら起動を止めます。ほかのサービスは、値がなくても動きます。Pi で毎晩動くバックアップのスクリプトも `docker compose` を使うので、値がないだけで全部が止まらないようにしています
- **パスワードは最初に起動したときだけ使われます**：あとから `.env` の値を変えても、Grafana のパスワードは変わりません。変えるときは `docker compose exec grafana grafana cli admin reset-admin-password <新しいパスワード>` を実行します
- **ntfy のトピックの名前は秘密の値です**：名前を知っている人は誰でも、そのトピックを読み書きできます。推測されない長いランダムな名前にして `.env` の `NTFY_TOPIC` に置き、Git には入れません。値がなければ、Grafana は起動しません
- **知らせの文面には、事実だけを書きます**：知らせは ntfy の公開サーバーを通り、運営者から見えます。文面は規則の名前と 1 行の説明だけにし、記事の中身やエラーの詳細は入れません
- **外への送信を止めます**：Grafana の利用状況の報告、更新の確認、ニュースの読み込みを切っています
- **コンテナの権限を絞ります**：どのコンテナも Linux の特権（capability）を外し、権限の昇格を禁止します。Prometheus と node-exporter は、ファイルシステムも読み取り専用です。node-exporter は Pi の `/proc`、`/sys`、`/` を読み取り専用で読みます

## 確かめ方

E2E（`e2e/`）は、立ち上げたあとに次を確かめます。

- Prometheus が 5 つの相手すべてから数字を集められていること
- 外（Traefik）から `/actuator/prometheus` を開いても、数字が返らないこと
- Grafana で、Prometheus を読めることと、ダッシュボードがあること
- ログインしないと、Grafana がダッシュボードを返さないこと
- Grafana が 4 つの知らせの規則を読み込み、どれも評価できること
- Grafana が知らせの規則の状態をまとめて保存する設定で動いていること
- Loki に、backend-a、backend-b、Traefik、web のログが集まっていること（E2E は profile `logs` を付けて、Loki と Alloy も起動します）
- 最後に、DB でプロジェクションを止めたことにすると、手元に立てた ntfy に「異常：プロジェクションが止まった」の知らせが届くこと

ログインなしで見られる設定にすると、ダッシュボードが 200 で返ることも確かめました。最後の確認で見つけられます。backend の Actuator の出し方は、`ActuatorEndpointsTests` が確かめます。
