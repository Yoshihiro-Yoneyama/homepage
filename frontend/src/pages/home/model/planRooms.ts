import { roomTitle, type SectionId, sectionOf } from "@/widgets/site-layout";

type Box = { readonly left: number; readonly top: number; readonly width: number; readonly height: number };

type RoomSpec = {
  readonly plate: string;
  readonly lead?: string;
  readonly body: readonly string[];
  readonly box: Box;
} & ({ readonly section: SectionId } | { readonly title: string });

export type PlanRoom = {
  readonly plate: string;
  readonly title: string;
  readonly lead?: string;
  readonly body: readonly string[];
  readonly box: Box;
  readonly link?: { readonly path: string; readonly hint: string };
};

const specs: readonly RoomSpec[] = [
  {
    plate: "01 ENTRANCE",
    title: "玄関 — About",
    lead: "Yoshihiro Yoneyama",
    body: ["backend engineer", "Rennes, France", "日本の企業の開発をフランスから"],
    box: { left: 94, top: 94, width: 252, height: 352 },
  },
  {
    plate: "02 WORKSHOP",
    title: "工房 — Work",
    lead: "このサイト",
    body: ["Spring Boot · React · Raspberry Pi 5"],
    box: { left: 374, top: 94, width: 432, height: 352 },
  },
  {
    plate: "03 STUDY",
    section: "study",
    body: ["経歴と技術スタック"],
    box: { left: 834, top: 94, width: 272, height: 272 },
  },
  {
    plate: "04 LIBRARY",
    section: "library",
    body: ["記事の一覧"],
    box: { left: 94, top: 474, width: 492, height: 192 },
  },
  {
    plate: "05 MACHINE",
    title: "機械室 — Server",
    body: ["Raspberry Pi 5", "docker compose"],
    box: { left: 614, top: 474, width: 192, height: 192 },
  },
  {
    plate: "06 POST",
    title: "郵便受け — Contact",
    body: ["お仕事のご相談"],
    box: { left: 834, top: 394, width: 272, height: 272 },
  },
];

export const planRooms: readonly PlanRoom[] = specs.map((spec) => {
  if (!("section" in spec)) {
    return spec;
  }
  const { section: id, ...room } = spec;
  const section = sectionOf(id);
  return { ...room, title: roomTitle(section), link: { path: section.path, hint: `→ ${section.label} を開く` } };
});

export const listedRooms = planRooms.flatMap(({ plate, title, link }) =>
  link === undefined ? [] : [{ plate, title, path: link.path }],
);
