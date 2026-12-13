# monitoring

サイトの動きを数字で集めて、グラフで見る仕組みです。Prometheus が数字を集め、Grafana が表示します。どれも Pi の中だけで動き、外には出しません。

```mermaid
flowchart LR
  subgraph pi["Raspberry Pi 5"]
    prometheus["Prometheus<br/>30 秒ごとに集め、15 日残す"]
    a["backend-a、backend-b<br/>/actuator/prometheus"]
    traefik["Traefik<br/>:8082"]
    node["node-exporter<br/>Pi の CPU、メモリー、ディスク、温度"]
    grafana["Grafana<br/>127.0.0.1:3000"]
  end
  mac["Mac のブラウザ"]

  prometheus --> a
  prometheus --> traefik
  prometheus --> node
  grafana --> prometheus
  mac -->|"SSH のポート転送"| grafana
```

## 設定

| ファイル | 中身 |
|---|---|
| `prometheus/prometheus.yml` | 数字を集める相手（backend 2 台、Traefik、node-exporter、Prometheus 自身）と間隔 |
| `grafana/provisioning/datasources/prometheus.yml` | Grafana から Prometheus を読む設定 |
| `grafana/provisioning/dashboards/dashboards.yml` | ダッシュボードをファイルから読む設定 |
| `grafana/dashboards/homepage.json` | ダッシュボード「homepage」 |

- **ダッシュボードはファイルで管理します**：画面から変えても保存できない設定（`allowUiUpdates: false`）にしています。変えるときは `homepage.json` を直してコミットします。Grafana のデータ（ボリューム `grafana-data`）が消えても、ダッシュボードは作り直せます
- **数字は使い捨てです**：Prometheus のデータ（ボリューム `prometheus-data`）はバックアップしません。15 日か 1GB を超えた古いものから消えます

## ダッシュボードで見られるもの

| 行 | パネル |
|---|---|
| サイト | backend-a、backend-b、Traefik が動いているか。ディスクの空き。Traefik が受けたリクエストの数（行き先とステータスごと）。API の応答の時間（平均と最大）。API の 4xx と 5xx の数。JVM のヒープ |
| Raspberry Pi | CPU とメモリーの使用率、温度 |

温度は Pi の温度センサー（`node_thermal_zone_temp`）から読みます。Mac で動かしたときは、仮想マシンにセンサーがないので空になります。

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
- **外への送信を止めます**：Grafana の利用状況の報告、更新の確認、ニュースの読み込みを切っています
- **コンテナの権限を絞ります**：どのコンテナも Linux の特権（capability）を外し、権限の昇格を禁止します。Prometheus と node-exporter は、ファイルシステムも読み取り専用です。node-exporter は Pi の `/proc`、`/sys`、`/` を読み取り専用で読みます

## 確かめ方

E2E（`e2e/`）は、立ち上げたあとに次を確かめます。

- Prometheus が 5 つの相手すべてから数字を集められていること
- 外（Traefik）から `/actuator/prometheus` を開いても、数字が返らないこと
- Grafana で、Prometheus を読めることと、ダッシュボードがあること
- ログインしないと、Grafana がダッシュボードを返さないこと

ログインなしで見られる設定にすると、ダッシュボードが 200 で返ることも確かめました。最後の確認で見つけられます。backend の Actuator の出し方は、`ActuatorEndpointsTests` が確かめます。
