import { roomTitle, type SectionId, sectionOf } from "@/widgets/site-layout";

export type Room = {
  readonly plate: string;
  readonly title: string;
  readonly path: string;
};

const plates: readonly { readonly section: SectionId; readonly plate: string }[] = [
  { section: "study", plate: "03 STUDY" },
  { section: "library", plate: "04 LIBRARY" },
];

export const rooms: readonly Room[] = plates.map(({ section, plate }) => {
  const room = sectionOf(section);
  return { plate, title: roomTitle(room), path: room.path };
});
