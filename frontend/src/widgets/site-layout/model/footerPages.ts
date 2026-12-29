export type FooterPageId = "legal" | "privacy";

export type FooterPage = {
  readonly id: FooterPageId;
  readonly path: string;
  readonly label: string;
  readonly french: string;
};

export const footerPages = [
  { id: "legal", path: "/legal", label: "運営者情報", french: "Mentions légales" },
  { id: "privacy", path: "/privacy", label: "プライバシーポリシー", french: "Confidentialité" },
] as const satisfies readonly FooterPage[];

export function footerPageTitle(id: FooterPageId): string {
  const page = footerPageOf(id);
  return `${page.label} — ${page.french}`;
}

export function footerPageOf(id: FooterPageId): FooterPage {
  const page = footerPages.find((candidate) => candidate.id === id);
  if (page === undefined) {
    throw new Error(`Unknown footer page: ${id}`);
  }
  return page;
}
