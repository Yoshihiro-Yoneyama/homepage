# homepage-e2e

本番と同じ `docker-compose.yaml` で全体を立ち上げ、ブラウザで通しの動作を 1 本確認します。動かすのは、cloudflared を除く本番のコンテナすべて（Traefik、nginx、backend 2 台、PostgreSQL、Flyway、Prometheus、node-exporter、Grafana、profile `logs` の Loki と Alloy）と、通知の届け先として手元に立てる ntfy です。部品ごとの確認は、frontend の Vitest と backend のテストが受け持ちます。

## 確認すること

通しの動作は `tests/blog.spec.ts` の 1 本です（1〜9）。Traefik の規則は `tests/traefik.spec.ts` で確かめます（10）。

1. ログインしていないと、管理画面はログイン画面へ移る
2. ログインして記事を書き、画像（PNG）を貼り、下書きとして保存して公開する
   - 1MiB を超える画像（約 2MB の PNG）も貼れて、nginx が配る。Traefik は 1MiB を超える本文を `/tmp` に書き出すので、読み取り専用のコンテナに書ける `/tmp` がないと 500 になる
   - 保存せずに画面を離れても、次に開いたときに「続きから書く」で戻せる
3. 公開した記事が、読者の一覧と記事のページに表示される（見出し、コードの色分け、ページのタイトル、画像。画像は nginx が `image/png`、`nosniff`、`immutable` で配る）
4. 記事のタグで絞り込める
5. スマホの幅（375px）で、どのページも横にはみ出さず、文字を打つ入力欄がどれも 16px 以上である（iPhone で触っても拡大されない）
6. 非公開にすると、読者には「ページが見つかりません」になる
7. 画面にセキュリティのヘッダーが付き、CSP に止められた読み込みがない（途中で開いたどの画面でも）
8. ログアウトすると、残っている書きかけを消すことを確かめてから、管理画面はまたログインを求める
9. ログインを続けて試すと、Traefik が 429（`TOO_MANY_REQUESTS`）で止める
10. Traefik の規則（`tests/traefik.spec.ts`）
    - 画像のアップロードの本文は 11MiB まで、ほかの API の本文は 1MiB まで。超えると Traefik が 413 で断り、backend には渡さない（backend も 413 を返すが、本文が Problem Details の JSON になるので区別できる）
    - ログインの回数は `X-Forwarded-For` を右から読んだ元の IP アドレスごとに数える。左に偽の IP アドレスを足して毎回変えても、6 回目で 429 になる。そのあとも、別の IP アドレスからのログインは 429 にならない。送る IP アドレスは文書用の範囲（`203.0.113.0/24`）なので、ヘッダーを付けない 1 と 9 のログインとは別に数えられ、テストの順番で結果が変わらない
11. 立ち上げたあと、次を確認する（`scripts/run.sh` が確認する。[monitoring/README.md](../monitoring/README.md)）
    - Prometheus が 5 つの相手すべてからメトリクスを集めていること
    - 外（Traefik）から `/actuator/prometheus` のメトリクスが見えないこと
    - Grafana が Prometheus を読め、ダッシュボードを持つこと。ログインしないとダッシュボードを返さないこと
    - Grafana が 5 つの通知の規則を読み込み、どれも評価できること。規則の状態をまとめて保存する設定で動いていること
    - Loki に、backend-a、backend-b、traefik、web のログが集まっていること
12. Playwright のテストのあと、4 つの並んだ流れで 0.1 秒ごとに `/api/posts` を呼び続けながら `scripts/rolling-update.sh` で backend を 1 台ずつ入れ替え（ローリングアップデート）、すべて 200 であること（`scripts/run.sh` が確認する）。1 本だけでは、Traefik の振り分けの順番がずれず、止まる台に当たる失敗を見逃すので、同時に送ります
13. 起動するとすぐ終了する backend のイメージ（`broken-backend.Dockerfile`）で入れ替え、`backend-a` で失敗する場面と `backend-b` で失敗する場面の両方で、2 台とも前のイメージに戻り、その間の一覧がすべて 200 であること（`scripts/run.sh` が確認する）
14. 最後に、DB でプロジェクションを止めたことにし、手元に立てた ntfy に「異常：プロジェクションが止まった」の通知が届くこと（`scripts/run.sh` が確認する）

リードモデルへの反映は非同期なので、読者側の確認は、表示されるまで読み込み直します（最大 30 秒）。

## 実行

```shell
npm ci
npx playwright install chromium   # 初回と、Playwright の版を上げたとき
npm test
```

- `npm test` は `scripts/run.sh` を実行します。イメージをビルドし、Compose のプロジェクト `homepage-e2e` を立ち上げ、テストを流し、終わったらコンテナとボリュームを削除します
- `npm test -- --headed` のように、Playwright の引数を渡せます
- `E2E_KEEP=1 npm test` なら、終わったあとも立ち上げたままにします。調べ終わったら、もう一度 `npm test` を流すと、始める前に片付けます
- 失敗したときは、`test-results/` にスクリーンショットとトレースが残ります。`npx playwright show-trace test-results/.../trace.zip` で、操作を 1 つずつ見られます
- 型の検査は `npm run typecheck` です

## CI

GitHub Actions の `e2e` ワークフロー（`.github/workflows/e2e.yml`）で流せます。push のたびではなく、Actions の画面から手動で実行します（`workflow_dispatch`）。イメージを毎回キャッシュなしでビルドするので、ほかの CI より時間がかかるためです。失敗したときは、レポートとトレースを成果物（`e2e-report`、7 日間）として残します。

依存（Playwright など）は、Dependabot が毎週確認します。Playwright の版を上げるプルリクエストが来たら、この手動実行で確認してから取り込みます。

## 仕組み

- **普段の開発用の環境には触れません**：Compose のプロジェクト名を `homepage-e2e` に分けるので、コンテナ、ネットワーク、DB のボリュームは別になります。リポジトリ直下の `.env` も読みません（`--env-file /dev/null`）
- **ポート**：Traefik を `127.0.0.1:18080`、Grafana を `127.0.0.1:13000` に出します（`E2E_HTTP_PORT`、`E2E_GRAFANA_PORT` で変えられます）。DB のポートは出しません（`compose.e2e.yaml` の `!reset`）
- **パスワードは、実行のたびに作ります**：DB のパスワードと管理者のパスワードを `openssl rand` で作り、管理者のパスワードは `htpasswd` で bcrypt のハッシュにして backend に渡します。どちらも Git にもファイルにも残りません。テストは、平文のパスワードを環境変数 `E2E_ADMIN_PASSWORD` で受け取ります
- **backend の起動を待ちます**：`docker-compose.yaml` の backend のヘルスチェック（Actuator の health）が成功するまで、`docker compose up --wait` が待ちます
- **Chromium だけで確認します**：セッションの Cookie には `Secure` が付いています。`http://localhost` は、Chromium では安全な接続として扱われるので、Cookie が送られます
- **Playwright は別の package にしています**：画面の依存（`frontend/`）にブラウザの自動操作を混ぜないためです。Playwright の版は、ブラウザの版と結び付くので固定しています
