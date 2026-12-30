export type SectionId = "home" | "entrance" | "atelier" | "library" | "contact";

export type Section = {
  readonly id: SectionId;
  readonly path: string;
  readonly label: string;
  readonly room: string;
  readonly compactRoom?: string;
};

export const sections = [
  { id: "home", path: "/", label: "Home", room: "1F PLAN", compactRoom: "ホーム" },
  { id: "entrance", path: "/profile", label: "Profile", room: "玄関" },
  { id: "atelier", path: "/work", label: "Works", room: "アトリエ" },
  { id: "library", path: "/posts", label: "Blog", room: "書庫" },
  { id: "contact", path: "/contact", label: "Contact", room: "郵便受け" },
] as const satisfies readonly Section[];

export function roomTitle(section: Section): string {
  return `${section.room} — ${section.label}`;
}

export function roomHeading(id: SectionId, subject: string): string {
  return `${sectionOf(id).room} — ${subject}`;
}

export function backLinkLabel(roomName: string): string {
  return /[!-~]$/.test(roomName) ? `${roomName} に戻る` : `${roomName}に戻る`;
}

export function sectionOf(id: SectionId): Section {
  const section = sections.find((candidate) => candidate.id === id);
  if (section === undefined) {
    throw new Error(`Unknown section: ${id}`);
  }
  return section;
}
