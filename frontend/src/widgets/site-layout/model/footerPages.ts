export type FooterPage = {
  readonly path: string;
  readonly label: string;
  readonly french: string;
};

export const footerPages = {
  legal: { path: "/legal", label: "運営者情報", french: "Mentions légales" },
  privacy: { path: "/privacy", label: "プライバシーポリシー", french: "Confidentialité" },
} as const satisfies Record<string, FooterPage>;

export type FooterPageId = keyof typeof footerPages;

export function isFooterPageId(value: unknown): value is FooterPageId {
  return typeof value === "string" && Object.hasOwn(footerPages, value);
}
