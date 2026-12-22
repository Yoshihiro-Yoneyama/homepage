import type { DrawingBox } from "@/shared/lib";
import { type SectionId, sectionOf } from "@/widgets/site-layout";

type RoomSpec = {
  readonly number: string;
  readonly lead?: string;
  readonly body: readonly string[];
  readonly equipment?: readonly string[];
  readonly box: DrawingBox;
} & (
  | { readonly section: SectionId; readonly title?: string; readonly hint: string }
  | { readonly room: string; readonly title: string }
);

export type PlanRoom = {
  readonly plate: string;
  readonly title: string;
  readonly lead?: string;
  readonly body: readonly string[];
  readonly equipment?: readonly string[];
  readonly box: DrawingBox;
  readonly link?: { readonly path: string; readonly hint: string };
};

const specs: readonly RoomSpec[] = [
  {
    number: "01",
    room: "玄関",
    title: "About",
    lead: "Yoshihiro Yoneyama",
    body: ["software engineer", "Rennes, France"],
    box: { left: 94, top: 94, width: 252, height: 352 },
  },
  {
    number: "02",
    section: "atelier",
    hint: "→ このサイトの構成",
    body: ["Spring Boot · React · Raspberry Pi 5", "イベントソーシング · CQRS · 無停止デプロイ"],
    box: { left: 374, top: 94, width: 432, height: 352 },
  },
  {
    number: "03",
    section: "study",
    hint: "→ 経歴と技術スタック",
    body: [],
    box: { left: 834, top: 94, width: 272, height: 272 },
  },
  {
    number: "04",
    section: "library",
    hint: "→ 記事の一覧",
    body: ["技術関連の記事"],
    box: { left: 94, top: 474, width: 492, height: 192 },
  },
  {
    number: "05",
    room: "機械室",
    title: "Server",
    body: [],
    equipment: ["cloudflared → traefik", "nginx · backend ×2", "postgres · Grafana"],
    box: { left: 614, top: 474, width: 192, height: 192 },
  },
  {
    number: "06",
    section: "contact",
    hint: "→ お仕事のご相談",
    body: [],
    box: { left: 834, top: 394, width: 272, height: 272 },
  },
];

export const planRooms: readonly PlanRoom[] = specs.map((spec) => {
  if (!("section" in spec)) {
    const { number, room, ...rest } = spec;
    return { ...rest, plate: `${number} ${room}` };
  }
  const { number, section: id, title, hint, ...rest } = spec;
  const section = sectionOf(id);
  return {
    ...rest,
    plate: `${number} ${section.room}`,
    title: title ?? section.label,
    link: { path: section.path, hint },
  };
});

export const listedRooms = planRooms.flatMap(({ plate, title, link }) =>
  link === undefined ? [] : [{ plate, title, path: link.path }],
);

export function plateOf(id: SectionId): string {
  const { path } = sectionOf(id);
  const room = planRooms.find((candidate) => candidate.link?.path === path);
  if (room === undefined) {
    throw new Error(`No room on the plan for section: ${id}`);
  }
  return room.plate;
}
