export type SectionId = "home" | "study" | "library";

export type Section = {
  readonly id: SectionId;
  readonly path: string;
  readonly label: string;
  readonly room: string;
};

export const sections = [
  { id: "home", path: "/", label: "Home", room: "1F PLAN" },
  { id: "study", path: "/profile", label: "Profile", room: "書斎" },
  { id: "library", path: "/posts", label: "Blog", room: "書庫" },
] as const satisfies readonly Section[];

export function roomTitle(section: Section): string {
  return `${section.room} — ${section.label}`;
}

export function sectionOf(id: SectionId): Section {
  const section = sections.find((candidate) => candidate.id === id);
  if (section === undefined) {
    throw new Error(`Unknown section: ${id}`);
  }
  return section;
}
