import type { Book } from "@/entities/post";
import { booksPerTier } from "./shelfSize";

const tierIndexes = [0, 1, 2] as const;

export type Tier = { readonly label: string; readonly books: readonly Book[] };

export function tiersOf(books: readonly Book[]): readonly Tier[] {
  return tierIndexes.map((index) => ({
    label: `${index + 1} 段目`,
    books: books.slice(index * booksPerTier, (index + 1) * booksPerTier),
  }));
}

export function hasFewBooks(books: readonly Book[]): boolean {
  return books.length < booksPerTier;
}
