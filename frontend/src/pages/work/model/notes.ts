export const details = [
  {
    label: "DETAIL 01",
    title: "イベントソーシングと CQRS",
    body: "記事の変更を出来事として積み、読むための写しを別に作ります",
  },
  {
    label: "DETAIL 02",
    title: "Raspberry Pi で動かす",
    body: "Raspberry Pi 5 で、Docker Compose のコンテナをまとめて動かします",
  },
  { label: "DETAIL 03", title: "管理画面から書く", body: "ログインした管理画面で、記事と自己紹介を書いて公開します" },
  {
    label: "DETAIL 04",
    title: "入口を開けずに公開する",
    body: "Cloudflare Tunnel で外から入る口を開けずに公開し、管理画面の前には Cloudflare Access を置いています",
  },
  {
    label: "DETAIL 05",
    title: "止めずに入れ替える",
    body: "backend を 2 台並べて 1 台ずつ入れ替えるので、backend を更新しているあいだも記事を読めます",
  },
] as const;
