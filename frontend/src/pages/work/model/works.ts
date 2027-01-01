import siteDiagram from "./diagrams/site.svg";
import siteCompactDiagram from "./diagrams/site-compact.svg";

export type Picture = { readonly src: string; readonly alt: string };

export type WorkFigure = {
  readonly full: Picture;
  readonly compact: Picture;
  readonly caption: string;
  readonly openLabel: string;
};

export type Choice = { readonly title: string; readonly body: string };

export type RecordedEvent = { readonly done: string; readonly name: string };

export type Decision = {
  readonly title: string;
  readonly reasons: readonly string[];
  readonly events: readonly RecordedEvent[];
  readonly result: string;
  readonly note: string;
};

export type Work = {
  readonly title: string;
  readonly lead: string;
  readonly decision: Decision;
  readonly choices: readonly Choice[];
  readonly figure: WorkFigure;
  readonly tools: string;
};

export const homepage: Work = {
  title: "このホームページ",
  lead: "DockerやTraefik、イベントソーシングを、実際に動かしながら学ぶために作りました。2026年11月から、設計から運用まで、個人でしています。",
  decision: {
    title: "記事だけ、上書きしないで保存しています",
    reasons: [
      "記事は「書いた」「直した」「公開した」を1件ずつ書き足して保存し、今の内容はそこから組み立てています（イベントソーシング）。前の内容は消えません。",
      "その代わり、一度書いたものは消せなくなります。そこで、消せないと困る個人情報には使いませんでした。プロフィール、連絡先、管理者のアカウントは、ふつうのテーブルに上書きしています。",
      "読者が見るのは、読みやすい形に作り直した別のテーブルです（CQRS）。形を変えたくなったら、最初の1件から流し直して作れます。",
    ],
    events: [
      { done: "下書きを作った", name: "PostDrafted" },
      { done: "本文を直した", name: "PostEdited" },
      { done: "公開した", name: "PostPublished" },
      { done: "タグを変えた", name: "PostEdited" },
    ],
    result: "順に足すと、今の記事になる",
    note: "記事1本ぶんの例。右はコードの中の名前です。",
  },
  choices: [
    {
      title: "サーバーを2台にして、更新中も止めない",
      body: "記事を返すサーバーを2台置き、1台ずつ新しくしています。新しいほうが起動しなければ、前のイメージに自動で戻ります。",
    },
    {
      title: "バックアップから戻せることを確かめた",
      body: "記事と画像は毎晩、暗号化してCloudflare R2に送っています。2026年12月には空の環境へ戻してみて、中身がそろうことを確かめました。",
    },
  ],
  figure: {
    full: {
      src: siteDiagram,
      alt: "このサイトの構成図。ブラウザから Cloudflare と Tunnel を通って Raspberry Pi 5 の cloudflared、Traefik に届き、画面と画像は nginx、API は 2 台の backend が返す。backend は PostgreSQL と画像の保管場所を使う。毎晩 restic が Cloudflare R2 へバックアップを送り、成否を Healthchecks.io に伝える。Prometheus がメトリクスを、Alloy と Loki がログを集め、Grafana が異常を見つけて ntfy からスマホに知らせる。UptimeRobot が外から監視する。deploy.sh が GitHub から取り込み、ビルドして 1 台ずつ入れ替える",
    },
    compact: {
      src: siteCompactDiagram,
      alt: "このサイトの構成図を簡単にしたもの。ブラウザから Cloudflare を通って Raspberry Pi 5 の Traefik に届き、nginx と 2 台の backend に分かれる。backend は PostgreSQL を使い、restic が毎晩 Cloudflare R2 へ送る。Prometheus と Grafana が監視し、異常を自分のスマホに知らせる",
    },
    caption: "太い白の線が、記事を開いたときに通る道です。点線はデプロイ、監視、通知です。",
    openLabel: "監視やデプロイも入った全部の図を開く",
  },
  tools: "画面はTypeScriptとReact、サーバーはJavaとSpring Boot、データベースはPostgreSQLです。",
};
