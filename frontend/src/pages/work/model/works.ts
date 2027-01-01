import { SOURCE_REPOSITORY_URL } from "@/shared/config";
import type { TechStackRow } from "@/shared/ui";
import siteDiagram from "./diagrams/site.svg";
import siteCompactDiagram from "./diagrams/site-compact.svg";

export type Term = { readonly label: string; readonly value: string };

export type Picture = { readonly src: string; readonly alt: string };

export type WorkFigure = {
  readonly full: Picture;
  readonly compact: Picture;
  readonly caption: string;
  readonly openLabel: string;
};

export type Work = {
  readonly number: string;
  readonly title: string;
  readonly lead: string;
  readonly facts: readonly Term[];
  readonly sourceUrl: string;
  readonly techStack: readonly TechStackRow[];
  readonly figure: WorkFigure;
  readonly details: readonly { readonly title: string; readonly body: string }[];
};

export const works: readonly Work[] = [
  {
    number: "W-01",
    title: "このサイトの構成",
    lead: "Raspberry Pi 5 の上で動かす、個人のホームページです。小さなサイトを、あえて本番に近い形で作っています。",
    facts: [
      { label: "期間", value: "2026-11 〜" },
      { label: "担当", value: "設計、開発、運用(個人)" },
    ],
    sourceUrl: SOURCE_REPOSITORY_URL,
    techStack: [
      { label: "BACKEND", value: "Java 25, Spring Boot" },
      { label: "FRONTEND", value: "TypeScript, React, React Router, vanilla-extract" },
      { label: "DATA", value: "PostgreSQL, Flyway, jOOQ" },
      {
        label: "INFRA",
        value: "Docker Compose, nginx, traefik, Raspberry Pi 5, Cloudflare Tunnel, Cloudflare Access",
      },
      { label: "BACKUP", value: "restic, Cloudflare R2" },
      { label: "MONITORING", value: "Prometheus, Grafana, Loki" },
      { label: "TEST", value: "Vitest, Playwright, ArchUnit, Testcontainers" },
    ],
    figure: {
      full: {
        src: siteDiagram,
        alt: "このサイトの構成図。ブラウザから Cloudflare と Tunnel を通って Raspberry Pi 5 の cloudflared、Traefik に届き、画面と画像は nginx、API は 2 台の backend が返す。backend は PostgreSQL と画像の保管場所を使う。毎晩 restic が Cloudflare R2 へ控えを送り、成否を Healthchecks.io に伝える。Prometheus がメトリクスを、Alloy と Loki がログを集め、Grafana が異常を見つけて ntfy からスマホに知らせる。UptimeRobot が外から見張る。deploy.sh が GitHub から取り込み、ビルドして 1 台ずつ入れ替える",
      },
      compact: {
        src: siteCompactDiagram,
        alt: "このサイトの構成図を簡単にしたもの。ブラウザから Cloudflare を通って Raspberry Pi 5 の Traefik に届き、nginx と 2 台の backend に分かれる。backend は PostgreSQL を使い、restic が毎晩 Cloudflare R2 へ送る。Prometheus と Grafana が見張り、異常を自分のスマホに知らせる",
      },
      caption: "実線 = リクエストとデータの流れ / 点線 = デプロイ、見張り、通知",
      openLabel: "監視やデプロイも入った全部の図を開く",
    },
    details: [
      {
        title: "イベントソーシングと CQRS",
        body: "記事の変更を出来事として積み、読むための写しを別に作ります。",
      },
      {
        title: "Raspberry Pi で動かす",
        body: "Raspberry Pi 5 で、Docker Compose のコンテナをまとめて動かします。",
      },
      { title: "管理画面から書く", body: "ログインした管理画面で、記事と自己紹介を書いて公開します。" },
      {
        title: "入口を開けずに公開する",
        body: "Cloudflare Tunnel で外から入る口を開けずに公開し、管理画面の前には Cloudflare Access を置いています。",
      },
      {
        title: "止めずに入れ替える",
        body: "backend を 2 台並べて 1 台ずつ入れ替えるので、backend を更新しているあいだも記事を読めます。",
      },
    ],
  },
];
