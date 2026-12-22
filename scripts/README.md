# scripts

Pi で使うスクリプトです。取り込みと入れ替え（ローリングアップデート。`deploy.sh`、`rolling-update.sh`）と、バックアップのためのものがあります。

## 取り込みと入れ替え

Pi で `scripts/deploy.sh` を実行すると、`git pull` で取り込み、変わったものに合わせて、必要なコンテナだけを入れ替えます。何を入れ替えるかは次の 2 つから決めます。

- 最後に入れ替えを終えたコミットから、取り込んだあとまでの Git の差分（設定ファイルや画面のソースのように、compose の外にあるファイルの変更を見つけるため）
- 動いているコンテナの設定が、compose のファイルと違うか（`.env` や compose のファイルを変えたときに、入れ替えを漏らさないため）

| 変わったもの | すること |
|---|---|
| `backend/`、`migration/`、`docker-compose.yaml` | `rolling-update.sh` で、backend を 1 台ずつ入れ替える（マイグレーションも流す） |
| `frontend/`、`web/`、`api/` | 画面をビルドして、web を再作成する。`api/openapi.json` が変わると、画面の型も変わるため |
| `traefik/` | Traefik を再作成して、設定を読み直す |
| `monitoring/prometheus/` | Prometheus を再作成する |
| `monitoring/grafana/` | Grafana を再作成する |
| `monitoring/loki/` | Loki を再作成する（動いているときだけ） |
| `monitoring/alloy/` | Alloy を再作成する（動いているときだけ）。ふだん止めているものを、入れ替えのついでに起動しないため |
| 設定が compose と違う backend | `rolling-update.sh` で入れ替える |
| 設定が compose と違う DB | 再作成せず、手で再作成するよう通知する |
| いつも | 止まっているサービスと、新しく増えたサービスを起動する（DB と backend は除く）。設定が compose と違うサービスは、このときに再作成される。最後に、すべてのサービスが動いているかを最大 180 秒待って確認する |

| 使い方 | 内容 |
|---|---|
| `scripts/deploy.sh` | 取り込んで入れ替える |
| `scripts/deploy.sh --dry-run` | 取り込まずに、何をするかだけを表示する |
| `scripts/deploy.sh --apply <コミット>` | そのコミットからの変更を、もう一度当てる。入れ替えの記録より前から当て直したいときに使う |

- **取り込んだあとの新しい `deploy.sh` で入れ替えます**：取り込みが終わると、取り込んだ `deploy.sh` に切り替えてから入れ替えます。新しく増えた手順や、`.env` に必要な値も、そのまま使えるようにするためです
- **`.env` を先に確認します**：必要な値（`POSTGRES_DB`、`POSTGRES_USER`、`POSTGRES_PASSWORD`、`GRAFANA_ADMIN_PASSWORD`、`NTFY_TOPIC`。`COMPOSE_PROFILES` に `public` があるときは `CLOUDFLARE_TUNNEL_TOKEN` も）がなければ、何を追加するかを表示して止まります。値は表示しません。`.env` がほかのユーザーから読める権限なら、600 にするよう注意を出します。値の作り方は [docs/raspberry-pi.md](../docs/raspberry-pi.md) の「動かし方」にあります
- **DB には触りません**：再作成するとサイトが止まり、データにも関わるためです。`db` の設定を変えたときは、手で入れ替えます
- **手で変えたファイルがあれば止まります**：Pi では Git で管理しているファイルを手で変えない決まりです。取り込みとぶつからないようにするためです
- **設定の違いは、compose の印で比べます**：compose は、コンテナを作るときに、設定から計算した印（`com.docker.compose.config-hash`）をコンテナに付けます。`docker compose config --hash` で計算し直した印と比べ、違えば入れ替えます。`migrate` は比べません。マイグレーションは毎回 `rolling-update.sh` が新しいコンテナで流すので、最初の起動のときに残ったコンテナの設定が古くても、問題ないためです
- **入れ替えを終えたコミットを記録し、次はそこから数えます**：すべてのサービスが動いたのを確かめたあと、そのときのコミットを Git の参照 `refs/deploy/deployed` に記録します。次に実行したときは、取り込む前の位置ではなく、この記録から取り込んだあとまでの差分で、何を入れ替えるかを決めます。手で `git pull` したあとや、取り込んだあとに入れ替えが途中で止まったとき（打ち間違いで `deploy.sh` が動かなかったときも）、取り込む前の位置から数えると差分がなく、compose の設定の印もソースコードの変更では変わらないので、backend や画面のコードが入れ替わらずに古いまま動き続けるためです。記録はサービスが動いたあとにだけ書くので、途中で止まったときは、次に同じ差分から当て直します。記録がまだないとき（このしくみを入れて最初の 1 回）は、これまでどおり取り込む前の位置から数えます。記録は Git の参照なので、`git status` に出ず、手で変えたファイルの確認にもかかりません。`git log -1 refs/deploy/deployed` で、いま動いているコミットを確かめられます
- **使わなくなったイメージを削除します**：すべてのサービスが動いたのを確認したあと、名前のないイメージ（`docker image prune`）と、7 日より古いビルドのキャッシュ（`docker builder prune --filter until=168h`）を削除します。ビルドを繰り返すと、古いイメージとキャッシュが SD カードを埋めていくためです。入れ替えに失敗したときは、原因を調べられるように残します。`rolling-update.sh` が名前を付けた前のイメージ（`homepage-backend:previous`）と、ボリュームは削除しません
- **手順の一覧は、先にすべて読み込んでから実行します**：一覧を 1 行ずつ読みながら実行すると、`rolling-update.sh` の中の `docker compose` が残りの一覧まで読み込んでしまい、Grafana の再作成などが実行されずに終わります。`deploy.sh` を変えるときは、この形を崩さないでください。`deploy-test.sh` が、この取りこぼしも確認します

### 確認方法

```shell
scripts/deploy-test.sh
```

変わったファイルの一覧から、実行する手順を正しく決めるかを確認します。CI（`.github/workflows/scripts.yml`）でも、shellcheck と一緒に流します。本物の構成では、E2E と同じ構成を立ち上げて `scripts/deploy.sh --apply` を流し、サイトを止めずに入れ替わることを確認しました。

## バックアップの流れ

Pi で動かす DB と画像を、毎日 Pi の外（Cloudflare R2）へ暗号化して送ります。SD カードや Pi が壊れても、記事と画像を失わないためです。

```
毎日 3:30    backup-offsite.sh
             ├─ backup-db.sh で DB を 1 ファイルに書き出す（Pi の中にも 14 日分を残す）
             └─ restic で、DB のファイルと画像のボリュームを暗号化して R2 へ送る
毎週日曜 5:00 backup-verify.sh    R2 の内容の 10% を実際に読み、壊れていないかを確認する
毎月（手で） restore-drill.sh     最新のバックアップを使い捨ての DB に戻し、内容を確認する
```

成功も失敗も Healthchecks.io に通知します。決まった時間までに通知が来なければ、メールが届きます。Pi ごと止まって、スクリプトが動かなかった場合にも気付けます。

## スクリプト

| ファイル | 役割 |
|---|---|
| `backup-common.sh` | ほかのスクリプトが読み込む共通の部品。設定の読み込みと権限の確認、restic の実行（Docker）、Healthchecks.io への通知 |
| `backup-init.sh` | R2 のバケットの中に restic のリポジトリを作る。最初に 1 回だけ |
| `backup-db.sh` | DB を `pg_dump` で 1 ファイルに書き出し、Pi の中に 14 日分を残す |
| `backup-offsite.sh` | `backup-db.sh` を呼び、DB のファイルと画像のボリュームを R2 へ送る |
| `backup-verify.sh` | R2 の内容の一部を読み、暗号とハッシュを検査する |
| `restore-drill.sh` | 復元の練習。動いているサイトには触れない |
| `backup.env.example` | `/etc/homepage/backup.env` の見本 |
| `homepage-backup.logrotate` | バックアップのログを月ごとに回す設定。`/etc/logrotate.d/` に置く |
| `backup-local-test.sh` | Mac の上で、ここまでの全部を通しで確認する |
| `deploy.sh` | 取り込んで、変わったものだけを入れ替える（上の節） |
| `deploy-test.sh` | `deploy.sh` の判断を確認する |
| `rolling-update.sh` | backend を 1 台ずつ新しいイメージに入れ替える。失敗したら前のイメージに戻す |

## 決めたこと

- **restic を使います**：暗号化（AES-256）、変わった部分だけを送る重複の除去、世代の管理、検査、復元が 1 つでできます。Docker のイメージ（タグとダイジェストを `backup-common.sh` に固定）で動かすので、Pi に入れる必要がありません
- **置き場所は Cloudflare R2 です**：S3 互換で、10GB まで無料、取り出しの通信料もかかりません。Cloudflare Tunnel と同じアカウントにまとめています
- **世代は削除せずに、すべて残します**：R2 のバケットロックで、送ったファイルを削除できなくしているためです（「安全のために」）。restic は前の日との違いだけを送るので、毎日増えるのは変わった分だけです。R2 の画面で使っている量をときどき確認し、無料の 10GB に近づいたら、古い世代の削除方法を考えます
- **DB は最新の 1 ファイルだけを送ります**：Pi の中の 14 日分を全部送ると、どの世代にも 14 ファイルが入ってしまいます。最新のファイルを、いつも同じ名前（`/backup/db/homepage.dump`）で送るので、restic が前の日との違いだけを送ります
- **画像はボリュームを読み取り専用で載せて送ります**：画像の名前は内容のハッシュなので、復元の練習では、全ファイルのハッシュを計算し直して壊れていないかを確認できます
- **復元の練習は使い捨ての PostgreSQL で行います**：Compose と同じイメージ（`docker-compose.yaml` の `postgres:` の行から読みます）で立てた DB に `pg_restore` し、イベントと画像の件数を表示します。記事の件数は数えません。リードモデルはイベントから再構築できるうえ、テーブルの名前が版ごとに変わるためです。画像のファイルが DB の行より少ないか、壊れたものがあれば失敗にします

## 安全のために

- **暗号化のパスワードをなくすと、二度と復元できません**：Pi の `/etc/homepage/restic-password` に置き、パスワード管理ソフトにも必ず控えます。Pi が壊れたときに必要になるのは、Pi の外にある控えのほうです
- **設定ファイルは root だけが読めるようにします**：`/etc/homepage/backup.env` とパスワードのファイルが 600 でなければ、スクリプトは動かずに止まります
- **R2 の鍵はこのバケットだけを読み書きできるものにします**：ほかのバケットやアカウントの設定には触れられません
- **鍵や Healthchecks.io の URL は Git に入れません**：Git に入るのは、値のない `backup.env.example` だけです
- **Healthchecks.io には Ping URL だけを受け付けます**：チェックの画面のアドレスを書くと、通知が毎回 404 で届かず、バックアップが止まっても気付けません。そこで設定を読むときに `https://hc-ping.com/` で始まるかを確認し、違えば止まります。通知が届かなかったときは、URL を伏せてログに残します
- **送ったバックアップは Pi の鍵では削除できません**：Pi を乗っ取られると、Pi に置いた R2 の鍵も使われます。この鍵はバケットの中のファイルを読み書きできるので、何もしなければ DB とバックアップの両方を削除され、記事と画像がどこにも残りません。そこで R2 のバケットロックで、restic が内容を置く場所（`config`、`keys/`、`data/`、`index/`、`snapshots/`）のファイルを、期限なしで削除できず、上書きもできなくしています。ロックの決まりを変えられるのは、Cloudflare のアカウントにログインした人だけで、Pi の鍵では外せません。restic が実行のたびに作って削除する目印（`locks/`）だけは、ロックしません。`backup-local-test.sh` が、バックアップを流してもロックする場所のファイルが 1 つも削除されないことを確認します
- **暗号化のパスワードを変えても、前のパスワードで開けます**：restic はパスワードごとに鍵のファイルを `keys/` に置きます。ロックで古い鍵のファイルを削除できないので、前のパスワードでもバックアップを開けます。前のパスワードが漏れて変えるときは、Cloudflare の画面で `keys/` のロックを一時的に外し、古い鍵のファイルを削除してから、ロックを戻します

## Pi でのバックアップの設定

1. **アカウント**：Cloudflare で R2 のバケット `homepage-backup` と、そのバケットだけに Object Read & Write できる API トークンを作ります。Healthchecks.io でチェックを 2 つ作ります（`homepage-backup`：周期 1 日、猶予 2 時間。`homepage-backup-verify`：周期 7 日、猶予 1 日）。設定ファイルに書くのは、各チェックの Ping URL（`https://hc-ping.com/` で始まるもの）です。チェックの画面のアドレス（`healthchecks.io/projects/…`）ではありません
2. **パスワードを作る**

   ```shell
   sudo install -d -m 700 /etc/homepage
   sudo sh -c 'umask 077; openssl rand -base64 32 > /etc/homepage/restic-password'
   sudo cat /etc/homepage/restic-password   # パスワード管理ソフトに控える
   ```

3. **設定ファイルを書く**：見本を写し、R2 の場所と鍵、Healthchecks.io の URL を書きます

   ```shell
   sudo install -m 600 scripts/backup.env.example /etc/homepage/backup.env
   sudo nano /etc/homepage/backup.env
   ```

4. **リポジトリを作り、1 回流す**

   ```shell
   sudo scripts/backup-init.sh
   sudo scripts/backup-offsite.sh
   sudo scripts/restore-drill.sh
   ```

   Healthchecks.io の画面で、`homepage-backup` が緑になったことを確認します

5. **ロックをかける**：Cloudflare の画面で、R2 のバケット `homepage-backup` の Settings にある Bucket lock rules を開きます。次の 5 つのプレフィックスに、期限なし（Indefinite）の決まりを 1 つずつ追加します。`locks/` は追加しません

   ```
   config
   keys/
   data/
   index/
   snapshots/
   ```

   追加したあとに `sudo scripts/backup-offsite.sh` をもう一度流し、成功することを確認します

6. **cron に登録する**：root の cron（`sudo crontab -e`）に次の 2 行を追加します。`<リポジトリの場所>` は、Pi で `cd ~/homepage && pwd` を実行して表示されたパスに置き換えます。例の `/home/pi` のままにすると、cron がスクリプトを見つけられずに失敗します

   ```
   30 3 * * * <リポジトリの場所>/scripts/backup-offsite.sh >> /var/log/homepage-backup.log 2>&1
   0 5 * * 0 <リポジトリの場所>/scripts/backup-verify.sh >> /var/log/homepage-backup.log 2>&1
   ```

7. **ログを回す**：cron が書き足す `/var/log/homepage-backup.log` は、何もしないと増え続けます。logrotate で月ごとに新しいファイルに替え、古いものは圧縮して 12 か月分だけ残します

   ```shell
   sudo install -m 644 scripts/homepage-backup.logrotate /etc/logrotate.d/homepage-backup
   sudo logrotate --debug /etc/logrotate.d/homepage-backup
   ```

   2 行目は設定を読めるかを試すだけで、ファイルは動かしません。エラーが出なければ、Pi OS が毎日動かす logrotate が、月が替わったあとに回します

8. **毎月、復元の練習をする**：`sudo scripts/restore-drill.sh`。最後に「復元の練習に成功しました」と出れば成功です

## Pi が壊れたときの戻し方

`/etc/homepage` は root だけが読めるので、設定を読む手順は `sudo` を付けて root で動かします。

1. [docs/raspberry-pi.md](../docs/raspberry-pi.md) の再構築の 1〜4（OS、SSH、自動更新、Docker、clone、`.env`）を済ませます
2. `/etc/homepage/restic-password` と `/etc/homepage/backup.env` を、「Pi でのバックアップの設定」の 2 と 3 と同じ権限で再作成します。パスワードは新しく作らず、控えておいたものを書きます
3. リポジトリの直下で、DB だけを起動します：`docker compose up -d db`
4. 最新のバックアップを取り出します

   ```shell
   sudo bash -c 'source scripts/backup-common.sh && load_config && mkdir -p /tmp/restore && run_restic --mount=/tmp/restore:/restore restore latest --host homepage --target /restore'
   ```

5. DB に読み込みます（`migrate` より先に。テーブルはダンプが作ります）。取り出したファイルは root のものなので、`sudo cat` で読みます

   ```shell
   sudo cat /tmp/restore/backup/db/homepage.dump | docker compose exec -T db sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner --exit-on-error'
   ```

6. 画像をボリュームに戻します：`docker compose create backend-a` でボリューム `homepage_images` を作り、`docker run --rm -v homepage_images:/images -v /tmp/restore/backup/images:/from:ro alpine cp -a /from/. /images/` で写します
7. 全体を起動します：`docker compose up -d`。`migrate` は、ダンプに入っている適用済みの記録を見て、何もしません
8. 取り出したファイルを削除します：`sudo rm -rf /tmp/restore`。DB のダンプが残ったままにならないようにするためです
9. バックアップの cron とログの回し方を登録し直します（「Pi でのバックアップの設定」の 6 と 7）

この手順は、`sudo` で動かすところを除いて、Mac の上の空の環境で通しで確認しました（次の節）。

### 空の環境に戻す練習

毎月の `restore-drill.sh` は DB のダンプを使い捨ての DB に戻すだけです。Pi ごと失ったときに、リポジトリと控えのパスワードと R2 だけからサイトを立て直せるかは確認できません。そこで、Mac の上の空の環境で、上の手順を通して流します。

練習では次のことに気をつけます。本番のサイトとバックアップを壊さないためです。

| 気をつけること | 理由 |
|---|---|
| R2 の鍵は、`homepage-backup` を読むだけのもの（Object Read only）を新しく作り、終わったら削除する。R2 の画面の Account Details にある API Tokens から作る | 練習で R2 に書き込んだり、削除したりしないため |
| `.env` に `COMPOSE_PROFILES=public` を書かない | cloudflared が Mac でも動くと、読者のリクエストの一部が Mac に流れる |
| `NTFY_TOPIC` は本番と別の名前にする | 練習の Grafana の通知が、スマホに届かないようにする |
| 別のプロジェクト名と、別のポートで動かす | 手元の開発の環境とぶつからないようにする |

1. 作業用の場所に、リポジトリを新しく clone し、`.env` を作ります
2. 同じ場所の `secrets/` に、`backup.env`（読むだけの鍵を書く）と `restic-password` を、どちらも 600 で作ります
3. ポートを変える上書きファイル `compose.restore.yaml` を、リポジトリの外に作ります

   ```yaml
   services:
     traefik:
       ports: !override
         - "127.0.0.1:18200:80"
     grafana:
       ports: !override
         - "127.0.0.1:13200:3000"
     db:
       ports: !reset []
   ```

4. リポジトリの中で、次を設定してから、上の 3〜8 を流します。ボリュームの名前は `homepage_images` ではなく `homepage-restore_images` になります

   ```shell
   export COMPOSE_PROJECT_NAME=homepage-restore COMPOSE_FILE=docker-compose.yaml:../compose.restore.yaml
   export BACKUP_ENV_FILE=<作業用の場所>/secrets/backup.env
   ```

手順の中では次の 2 か所を変えます。

- **`sudo` を付けません**：`secrets/` のファイルも取り出したファイルも自分のものだからです。4 は同じコマンドを `bash -c '…'` で、5 は `sudo cat` の代わりに `< <取り出す先>/backup/db/homepage.dump` で、8 は `rm -rf <取り出す先>` で動かします。`sudo` を付けると、`export` した `BACKUP_ENV_FILE` が root に渡りません
- **restic に `--no-lock` を付けます**：restic は作業中の印をリポジトリに書きます。読むだけの鍵では書けないので、`unable to create lock in backend: … Access Denied` で止まります。印を書かずに読むよう、`run_restic --mount=<取り出す先>:/restore --no-lock restore latest --host homepage --target /restore` とします。Pi の本物の鍵で戻すときは要りません

最後に、Pi と練習の環境で同じものを数え、比べます。練習の環境では、ボリュームの名前を `homepage-restore_images` に替えます。

```shell
docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -At -c "select count(*) from homepage_command.events" -c "select count(*) from homepage_image.images"'
docker run --rm -v homepage_images:/images:ro alpine sh -c 'cd /images && sha256sum *'
```

イベントと画像の行の数、画像の SHA-256 が同じなら、戻せています。記事の一覧はイベントから再構築されるので、管理画面で記事が見えることも確認します。2026 年 12 月 16 日の練習では、画像を 1 枚貼った下書きの記事で、どれも同じでした。下書きは公開の一覧に出ず、`migrate` は「up to date」と表示して何もしませんでした。

## Mac での確認

```shell
scripts/backup-local-test.sh
```

R2 の代わりに、S3 互換の versitygw（`versity/versitygw:v1.11.0`）を手元に立てます。E2E の環境（記事 1 件と画像 1 枚）を残したまま、初回の準備、毎日のバックアップを 2 回、毎週の検査、復元の練習の順に流し、画像が 1 枚戻って壊れていないことを確認してから、全部を片付けます。鍵とパスワードは、そのたびにランダムに作ります。
