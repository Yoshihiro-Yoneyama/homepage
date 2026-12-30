export type LegalLink = { readonly label: string; readonly href: string } | { readonly email: string };

export type LegalFact =
  | { readonly label: string; readonly value: string; readonly href?: string }
  | { readonly label: string; readonly email: string };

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
