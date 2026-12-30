const tagInks = ["mint", "sky", "coral", "lilac", "sand"] as const;

export type BookInk = (typeof tagInks)[number] | "paper";

const bookSizes = ["short", "medium", "tall"] as const;

export type BookSize = (typeof bookSizes)[number];

const thickestLength = 8000;

function numberFrom(text: string): number {
  return Array.from(text).reduce((sum, char) => (sum * 31 + (char.codePointAt(0) ?? 0)) % 1_000_003, 7);
}

export function bookInkOf(tags: readonly string[]): BookInk {
  const [first] = tags;
  return first === undefined ? "paper" : (tagInks[numberFrom(first.toLowerCase()) % tagInks.length] ?? "paper");
}

export function bookSizeOf(slug: string): BookSize {
  return bookSizes[numberFrom(slug) % bookSizes.length] ?? "medium";
}

export function bookThicknessOf(length: number): number {
  return Math.min(1, Math.sqrt(length / thickestLength));
}
