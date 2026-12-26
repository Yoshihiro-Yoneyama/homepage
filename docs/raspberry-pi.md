# Raspberry Pi

サイトを動かす Raspberry Pi 5 の設定です。秘密の値（パスワードや鍵）は書きません。

Pi が壊れて再構築するときは、次の順に進めます。

1. Raspberry Pi OS を入れ、Mac から SSH でつなぐ（この文書の「SSH は鍵だけにする」）
2. OS の更新を自動で入れる（この文書の「OS の更新を自動で入れる」）
3. Docker の公式の手順で Docker を入れ、`systemctl is-enabled docker` が `enabled` であることを確認する
4. リポジトリを clone し、直下に `.env` を作る（この文書の「動かし方」）
5. バックアップから DB と画像を戻し、全体を起動し、バックアップの cron とログの回し方を登録し直す（[scripts/README.md](../scripts/README.md) の「Pi が壊れたときの戻し方」）。R2 のリポジトリとロックの決まりは R2 に残っているので、再作成しません

## 動かし方

Mac で開発し、Pi は取り込みと起動だけを行います。最初の 1 回は次のように全体を起動します。

```shell
cd <リポジトリの場所>
git pull
COMPOSE_BAKE=false docker compose up -d --build
docker compose ps
```

- `<リポジトリの場所>` は、Pi で `cd ~/homepage && pwd` を実行して表示されるパスです
- **`docker compose ps` の見方**：backend-a、backend-b、traefik、access-log、db、prometheus、grafana が `healthy`、web と node-exporter が `Up`、migrate が `Exited (0)` なら動いています。`COMPOSE_PROFILES=public` のときは cloudflared も `Up` です。Loki と Alloy は、ふだんは出てきません（[monitoring/README.md](../monitoring/README.md) の「ログ」）
- **`IMAGE` が `sha256:…` で `CREATED` が古いとき**：コンテナが新しいイメージで再作成されていません。もう一度 `docker compose up -d --build` を実行します
- **2 回目からは `scripts/deploy.sh` を使います**：`docker compose up -d --build` で全体を再作成すると、2 台の backend が同時に再作成され、サイトが止まるためです。使い方は [scripts/README.md](../scripts/README.md) の「取り込みと入れ替え」にあります
- **`COMPOSE_BAKE=false`**：Compose がビルドを `docker buildx bake` に任せると、ビルドが終わったあとに進まなくなることがあるため、bake を使わずにビルドします

### `.env` に書く値

`.env` はリポジトリの直下に置き、権限を 600 にします。内容は Git に入れず、パスワードと鍵はパスワード管理アプリに控えます。

| キー | 内容 | 作り方 | 必要か |
|---|---|---|---|
| `POSTGRES_DB`、`POSTGRES_USER` | DB の名前とユーザー名 | 好きな名前を書く | 必ず |
| `POSTGRES_PASSWORD` | DB のパスワード | `openssl rand -base64 24` | 必ず |
| `ADMIN_LOGIN_ID`、`ADMIN_PASSWORD_HASH` | 最初の管理者のログイン ID とパスワードのハッシュ | ハッシュは `'{bcrypt}$2y$12$…'` の形で、一重引用符で囲む。作り方は [backend/docs/api.md](../backend/docs/api.md) の「最初の管理者」 | 最初の管理者を作るときだけ。管理者が 1 人もいないときだけ作られる。片方だけを書くと backend が起動しない |
| `GRAFANA_ADMIN_PASSWORD` | Grafana の管理者のパスワード | `openssl rand -base64 24` | 必ず。ないと Grafana が起動しない |
| `NTFY_TOPIC` | 通知を受け取る ntfy のトピックの名前 | `echo "NTFY_TOPIC=homepage-$(openssl rand -hex 16)" >> .env`。スマホの ntfy のアプリで同じ名前を購読する | 必ず。ないと Grafana が起動しない |
| `COMPOSE_PROFILES` | `public` と書くと、Cloudflare へつなぐ cloudflared が起動する | `COMPOSE_PROFILES=public` | 公開する Pi だけ。Mac と復元の練習では書かない |
| `CLOUDFLARE_TUNNEL_TOKEN` | Cloudflare Tunnel の鍵 | [cloudflare.md](cloudflare.md) の「トンネル」で控えたもの | `COMPOSE_PROFILES` に `public` があるとき |

- **「必ず」の値がないと、`scripts/deploy.sh` は止まります**：追加する値の名前だけを表示し、値は表示しません。`POSTGRES_` の 3 つがなければ、`docker compose` も起動しません
- **`NTFY_TOPIC` は秘密の値です**：名前を知っている人は誰でも、そのトピックを読み書きできます
- **`GRAFANA_ADMIN_PASSWORD` は最初の起動のときだけ使われます**：あとから変える方法は [monitoring/README.md](../monitoring/README.md) の「安全のために」にあります

## コンテナを止めたままにしない

コンテナは `restart: unless-stopped` なので、Pi を再起動しても Docker が起動し直します。ただし、`docker compose stop` で止めたものや、`docker compose up`（`-d` なし）を `Ctrl + C` で抜けて止まったものは、「手で止めた」扱いになり、再起動しても戻りません。

作業のために止めたときは、終わったら必ず `docker compose up -d` で起動し直します。止めたままだと、サイトが止まり、毎晩のバックアップも失敗します（Healthchecks.io からメールが届きます）。手で止めたあとに Pi を再起動して、23 時間止まったままになったことがあります。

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

鍵でログインできることを確認してから行います。作業中はつないでいる画面を 1 つ開いたままにしておきます。設定を間違えても、その画面から直せます。

```shell
sudo sh -c 'printf "PasswordAuthentication no\nKbdInteractiveAuthentication no\nPermitRootLogin no\n" > /etc/ssh/sshd_config.d/10-homepage-hardening.conf'
sudo sshd -t && sudo systemctl reload ssh
sudo sshd -T | grep -E "^(passwordauthentication|kbdinteractiveauthentication|permitrootlogin|pubkeyauthentication) "
```

最後のコマンドで、`passwordauthentication no`、`kbdinteractiveauthentication no`、`permitrootlogin no`、`pubkeyauthentication yes` になれば狙いどおりです。

- **ファイル名を `10-` で始める理由**：Raspberry Pi OS の `50-cloud-init.conf` が `PasswordAuthentication yes` を設定しています。SSH のサーバーは同じ項目の最初の値を使い、追加の設定ファイルは名前の順に読むので、`50-` より前に読まれる名前にします
- **確認方法**：Mac の新しいターミナルで、`ssh <ユーザー名>@<つなぎ先>` でパスワードを聞かれずに入れること、`ssh -o PubkeyAuthentication=no -o PreferredAuthentications=password <ユーザー名>@<つなぎ先> true` が `Permission denied (publickey)` になることを確認します
- **元に戻すとき**：開いたままの画面で `sudo rm /etc/ssh/sshd_config.d/10-homepage-hardening.conf && sudo systemctl reload ssh`
- **Mac をなくしたとき**：Pi に画面とキーボードを直接つないでログインします。そのときと `sudo` のときに Pi のパスワードが要るので、パスワード管理アプリに控えておきます

## OS の更新を自動で入れる

```shell
sudo apt update
sudo apt install -y unattended-upgrades apt-listchanges
cat /etc/apt/apt.conf.d/20auto-upgrades        # Update-Package-Lists と Unattended-Upgrade が "1"
sudo sh -c 'printf "Unattended-Upgrade::Automatic-Reboot \"true\";\nUnattended-Upgrade::Automatic-Reboot-Time \"now\";\n" > /etc/apt/apt.conf.d/52homepage-unattended-upgrades'
sudo unattended-upgrade --dry-run --debug 2>&1 | tail -20
systemctl list-timers 'apt-daily*'
```

- **入れるのは Debian のリポジトリの更新です**（既定のまま）。セキュリティ更新のほか、Debian のポイントリリースの修正も入ります。Raspberry Pi の独自のリポジトリ（カーネルやファームウェア）と Docker は、急に変わると動作しなくなるおそれがあるので、月に 1 回の復元の練習の日に、手で `sudo apt full-upgrade` を実行します
- **更新は毎朝 6 時から 7 時ごろに入ります**（`apt-daily-upgrade.timer`。時刻は機械ごとにわざとずらされます）
- **再起動が必要な更新のときだけ、すぐに再起動します**（`Automatic-Reboot-Time "now"`）。サイトは 1〜2 分止まり、コンテナは自動で戻ります。毎晩 3:30 のバックアップとは重なりません
- **ファイル名を `52` で始める理由**：既定の設定（`50unattended-upgrades`）より後に読ませて、こちらの値を効かせるためです。効いている値は `apt-config dump | grep Automatic-Reboot` で確認できます
- **動作したあとの確認方法**：更新の記録は `/var/log/unattended-upgrades/unattended-upgrades.log`、最後に起動した時刻は `uptime -s` で分かります

## 管理画面の開き方

管理画面は `https://<ドメイン>/admin` で開きます。Cloudflare Access のメールの数字を入れてから、サイトのパスワードでログインします（[cloudflare.md](cloudflare.md)）。

セッションの Cookie に `Secure` を付けているので、ブラウザは HTTPS か `localhost` のときしか Cookie を送りません。Pi の IP アドレスで管理画面を開くと、ログインしてもすぐにログイン画面に戻されます。

Grafana は外に出していないので、Mac から SSH のポート転送で開きます（[monitoring/README.md](../monitoring/README.md) の「開き方」）。
