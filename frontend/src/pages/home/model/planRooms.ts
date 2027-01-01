import type { DrawingBox } from "@/shared/lib";
import { type SectionId, sectionOf } from "@/widgets/site-layout";

type RoomSpec = {
  readonly section: SectionId;
  readonly body?: string;
  readonly hint: string;
  readonly box: DrawingBox;
};

export type PlanRoom = RoomSpec & {
  readonly plate: string;
  readonly title: string;
  readonly path: string;
};

const specs: readonly RoomSpec[] = [
  {
    section: "entrance",
    hint: "経歴と技術スタック",
    box: { left: 94, top: 94, width: 332, height: 312 },
  },
  {
    section: "atelier",
    hint: "実績を見る",
    box: { left: 454, top: 94, width: 652, height: 312 },
  },
  {
    section: "library",
    body: "日々思っていること",
    hint: "記事の一覧",
    box: { left: 94, top: 434, width: 672, height: 232 },
  },
  {
    section: "contact",
    hint: "お仕事のご相談",
    box: { left: 794, top: 434, width: 312, height: 232 },
  },
];

export const planRooms: readonly PlanRoom[] = specs.map((spec) => {
  const { room, label, path } = sectionOf(spec.section);
  return { ...spec, plate: room, title: label, path };
});
