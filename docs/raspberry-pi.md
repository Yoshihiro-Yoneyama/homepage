# Raspberry Pi

サイトを動かす Raspberry Pi 5 の設定です。秘密の値（パスワードや鍵）は書きません。

Pi が壊れて作り直すときは、次の順に進めます。

1. Raspberry Pi OS を入れ、Mac から SSH でつなぐ（この文書の「SSH は鍵だけにする」）
2. OS のセキュリティ更新を自動で入れる（この文書の「OS のセキュリティ更新を自動で入れる」）
3. Docker の公式の手順で Docker を入れ、`systemctl is-enabled docker` が `enabled` であることを確かめる
4. リポジトリを clone し、直下に `.env` を作る（この文書の「動かし方」）
5. バックアップから DB と画像を戻す（[scripts/README.md](../scripts/README.md) の「Pi が壊れたときの戻し方」）
6. 全体を起動し、バックアップの cron を登録し直す（[scripts/README.md](../scripts/README.md) の「Pi でのバックアップの設定」）

## 動かし方

Mac で開発し、Pi は取り込みと起動だけを行います。

```shell
cd <リポジトリの場所>
git pull
COMPOSE_BAKE=false docker compose up -d --build
docker compose ps        # backend-a と backend-b と traefik が healthy、web と db が Up、migrate が Exited (0)
```

- `<リポジトリの場所>` は、Pi で `cd ~/homepage && pwd` を実行して表示されるパスです
- **2 回目からは `scripts/deploy.sh` を使います**：`git pull` で取り込み、変わったものに合わせて、必要なコンテナだけを入れ替えます。`docker compose up -d --build` で全体を作り直すのは、最初の 1 回だけです。2 台の backend が同時に作り直され、サイトが止まるためです。何をするかは `scripts/deploy.sh --dry-run` で、取り込む前に確かめられます。詳しくは [scripts/README.md](../scripts/README.md) の「取り込みと入れ替え」にあります
- `COMPOSE_BAKE=false` は、ビルドが終わったあとに止まる不具合を避けるためです（[e2e/README.md](../e2e/README.md) の「つまずいたこと」）
- `docker compose ps` の `IMAGE` が `sha256:…` で、`CREATED` が古いままなら、コンテナが新しいイメージで作り直されていません。もう一度 `docker compose up -d --build` を実行します
- `.env` には DB の設定と、最初の管理者（`ADMIN_LOGIN_ID`、`ADMIN_PASSWORD_HASH`）を書きます。書き方は [backend/docs/api.md](../backend/docs/api.md) の「最初の管理者」にあります
- `.env` には Grafana の管理者のパスワード（`GRAFANA_ADMIN_PASSWORD`）も書きます。`openssl rand -base64 24` で作り、パスワード管理アプリに控えます。書かないと、Grafana だけが起動しません（[monitoring/README.md](../monitoring/README.md)）
- `.env` には、知らせを受け取る ntfy のトピックの名前（`NTFY_TOPIC`）も書きます。`echo "NTFY_TOPIC=homepage-$(openssl rand -hex 16)" >> .env` で作り、スマホの ntfy のアプリで同じ名前を購読します。名前を知っている人は誰でも読み書きできるので、Git には入れません。書かないと、Grafana は起動しません
- 公開するときは、`.env` に `COMPOSE_PROFILES=public` と、Cloudflare Tunnel の鍵（`CLOUDFLARE_TUNNEL_TOKEN`）を書きます。`public` があるときだけ、Cloudflare へつなぐ cloudflared のコンテナが起動します。鍵がないと、`scripts/deploy.sh` は何を足すかを表示して止まります。鍵は Git に入れず、パスワード管理アプリに控えます。Cloudflare 側の設定は [cloudflare.md](cloudflare.md) にあります

## コンテナを止めたままにしない

コンテナは `restart: unless-stopped` なので、Pi を再起動しても Docker が起動し直します。ただし、`docker compose stop` で止めたものや、`docker compose up`（`-d` なし）を `Ctrl + C` で抜けて止まったものは、「手で止めた」扱いになり、再起動しても戻りません。

作業のために止めたときは、終わったら必ず `docker compose up -d` で起動し直します。止めたままだと、サイトが止まり、毎晩のバックアップも失敗します（Healthchecks.io からメールが届きます）。実際に一度、手で止めたあとに Pi を再起動して、23 時間止まったままになりました。

## SSH は鍵だけにする

パスワードでのログインと、root での直接のログインを止めます。

### Mac で鍵を作って登録する

```shell
ls ~/.ssh/id_ed25519.pub || ssh-keygen -t ed25519 -C "mac-homepage"   # なければ作る。パスフレーズを付ける
ssh-copy-id <ユーザー名>@<つなぎ先>                                   # 公開鍵を Pi に登録する
ssh -o PreferredAuthentications=publickey -o PasswordAuthentication=no <ユーザー名>@<つなぎ先> true && echo "鍵でログインできます"
```

パスフレーズを毎回打たずに済ませるため、Mac の `~/.ssh/config`（権限 600）に次を書き、`ssh-add --apple-use-keychain ~/.ssh/id_ed25519` で一度だけ登録します。

```
Host *
    UseKeychain yes
    AddKeysToAgent yes
    IdentityFile ~/.ssh/id_ed25519
```

### Pi でパスワードのログインを止める

鍵でログインできることを確かめてから行います。作業中はつないでいる画面を 1 つ開いたままにしておきます。設定を間違えても、その画面から直せます。

```shell
sudo sh -c 'printf "PasswordAuthentication no\nKbdInteractiveAuthentication no\nPermitRootLogin no\n" > /etc/ssh/sshd_config.d/10-homepage-hardening.conf'
sudo sshd -t && sudo systemctl reload ssh
sudo sshd -T | grep -E "^(passwordauthentication|kbdinteractiveauthentication|permitrootlogin|pubkeyauthentication) "
```

最後のコマンドで、`passwordauthentication no`、`kbdinteractiveauthentication no`、`permitrootlogin no`、`pubkeyauthentication yes` になれば狙いどおりです。

- **ファイル名を `10-` で始める理由**：Raspberry Pi OS の `50-cloud-init.conf` が `PasswordAuthentication yes` を設定しています。SSH のサーバーは同じ項目の最初の値を使い、追加の設定ファイルは名前の順に読むので、`50-` より前に読まれる名前にします
- **確かめ方**：Mac の新しいターミナルで、`ssh <ユーザー名>@<つなぎ先>` でパスワードを聞かれずに入れること、`ssh -o PubkeyAuthentication=no -o PreferredAuthentications=password <ユーザー名>@<つなぎ先> true` が `Permission denied (publickey)` になることを確かめます
- **元に戻すとき**：開いたままの画面で `sudo rm /etc/ssh/sshd_config.d/10-homepage-hardening.conf && sudo systemctl reload ssh`
- **Mac をなくしたとき**：Pi に画面とキーボードを直接つないでログインします。そのときと `sudo` のときに Pi のパスワードが要るので、パスワード管理アプリに控えておきます

## OS のセキュリティ更新を自動で入れる

```shell
sudo apt update
sudo apt install -y unattended-upgrades apt-listchanges
cat /etc/apt/apt.conf.d/20auto-upgrades        # Update-Package-Lists と Unattended-Upgrade が "1"
sudo sh -c 'printf "Unattended-Upgrade::Automatic-Reboot \"true\";\nUnattended-Upgrade::Automatic-Reboot-Time \"now\";\n" > /etc/apt/apt.conf.d/52homepage-unattended-upgrades'
sudo unattended-upgrade --dry-run --debug 2>&1 | tail -20
systemctl list-timers 'apt-daily*'
```

- **入れるのは Debian のセキュリティ更新だけです**（既定のまま）。Raspberry Pi の独自のリポジトリ（カーネルやファームウェア）と Docker は、急に変わると動かなくなるおそれがあるので、月に 1 回の復元の練習の日に、手で `sudo apt full-upgrade` を実行します
- **更新は毎朝 6 時から 7 時ごろに入ります**（`apt-daily-upgrade.timer`。時刻は機械ごとにわざとずらされます）
- **再起動が必要な更新のときだけ、すぐに再起動します**（`Automatic-Reboot-Time "now"`）。サイトは 1〜2 分止まり、コンテナは自動で戻ります。毎晩 3:30 のバックアップとは重なりません
- **ファイル名を `52` で始める理由**：既定の設定（`50unattended-upgrades`）より後に読ませて、こちらの値を効かせるためです。効いている値は `apt-config dump | grep Automatic-Reboot` で確かめられます
- **動いたあとの確かめ方**：更新の記録は `/var/log/unattended-upgrades/unattended-upgrades.log`、最後に起動した時刻は `uptime -s` で分かります

## 管理画面と Grafana の開き方

管理画面は公開したアドレスの `https://<ドメイン>/admin` で開きます。Cloudflare Access のメールの数字を入れてから、サイトのパスワードでログインします（[cloudflare.md](cloudflare.md)）。

セッションの Cookie に `Secure` を付けているので、ブラウザは HTTPS か `localhost` のときしか Cookie を送りません。Pi の IP アドレスで管理画面を開くと、ログインしてもすぐにログイン画面に戻されます。

Grafana は外に出していないので、Mac から SSH のポート転送でつなぎます。

```shell
ssh -N -L 3000:localhost:3000 <ユーザー名>@<つなぎ先>
```

つないだまま、Mac のブラウザで `http://localhost:3000` を開きます。

## バックアップ

DB と画像を、毎晩 Cloudflare R2 へ暗号化して送ります。設定と復元の手順は [scripts/README.md](../scripts/README.md) にあります。
