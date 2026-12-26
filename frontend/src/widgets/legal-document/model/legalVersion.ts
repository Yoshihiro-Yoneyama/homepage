export type LegalLink = { readonly label: string; readonly href: string };

export type LegalFact = { readonly label: string; readonly value: string; readonly href?: string };

export type LegalSection = {
  readonly heading: string;
  readonly paragraphs?: readonly string[];
  readonly facts?: readonly LegalFact[];
  readonly links?: readonly LegalLink[];
};

export type LegalVersion = {
  readonly lang: "fr" | "ja";
  readonly name: string;
  readonly sections: readonly LegalSection[];
};

export function mailHrefOf(email: string): string {
  return `mailto:${email}`;
}
