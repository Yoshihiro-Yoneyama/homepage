import type { DrawingBox } from "@/shared/lib";
import { type SectionId, sectionOf } from "@/widgets/site-layout";

type RoomSpec = {
  readonly number: string;
  readonly section: SectionId;
  readonly body: readonly string[];
  readonly hint: string;
  readonly box: DrawingBox;
};

export type PlanRoom = {
  readonly section: SectionId;
  readonly plate: string;
  readonly title: string;
  readonly path: string;
  readonly body: readonly string[];
  readonly hint: string;
  readonly box: DrawingBox;
};

export const introduction: readonly string[] = ["建築から、ソフトウェアへ。", "だから、このサイトは平面図です。"];

const specs: readonly RoomSpec[] = [
  {
    number: "01",
    section: "entrance",
    body: introduction,
    hint: "経歴と技術スタック",
    box: { left: 94, top: 94, width: 332, height: 312 },
  },
  {
    number: "02",
    section: "atelier",
    body: ["作ったものと、その中身"],
    hint: "実績を見る",
    box: { left: 454, top: 94, width: 652, height: 312 },
  },
  {
    number: "03",
    section: "library",
    body: ["技術関連の記事"],
    hint: "記事の一覧",
    box: { left: 94, top: 434, width: 672, height: 232 },
  },
  {
    number: "04",
    section: "contact",
    body: [],
    hint: "お仕事のご相談",
    box: { left: 794, top: 434, width: 312, height: 232 },
  },
];

export const planRooms: readonly PlanRoom[] = specs.map(({ number, ...spec }) => {
  const { room, label, path } = sectionOf(spec.section);
  return { ...spec, plate: `${number} ${room}`, title: label, path };
});

export function plateOf(section: SectionId): string {
  const room = planRooms.find((candidate) => candidate.section === section);
  if (room === undefined) {
    throw new Error(`No room on the plan for section: ${section}`);
  }
  return room.plate;
}
