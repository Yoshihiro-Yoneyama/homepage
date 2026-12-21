export type SectionId = "home" | "atelier" | "study" | "library" | "contact";

export type Section = {
  readonly id: SectionId;
  readonly path: string;
  readonly label: string;
  readonly room: string;
};

export const sections = [
  { id: "home", path: "/", label: "Home", room: "1F PLAN" },
  { id: "atelier", path: "/work", label: "Works", room: "アトリエ" },
  { id: "study", path: "/profile", label: "Profile", room: "書斎" },
  { id: "library", path: "/posts", label: "Blog", room: "書庫" },
  { id: "contact", path: "/contact", label: "Contact", room: "郵便受け" },
] as const satisfies readonly Section[];

export function roomTitle(section: Section): string {
  return `${section.room} — ${section.label}`;
}

export function roomHeading(id: SectionId, subject: string): string {
  return `${sectionOf(id).room} — ${subject}`;
}

export function backLinkLabel(section: Section): string {
  return /[!-~]$/.test(section.room) ? `${section.room} に戻る` : `${section.room}に戻る`;
}

export function sectionOf(id: SectionId): Section {
  const section = sections.find((candidate) => candidate.id === id);
  if (section === undefined) {
    throw new Error(`Unknown section: ${id}`);
  }
  return section;
}
