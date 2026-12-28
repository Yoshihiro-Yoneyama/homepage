import { type Book, type BookInk, bookInkOf, bookThicknessOf } from "@/entities/post";
import type { DrawingBox } from "@/shared/lib";

export type PlanBook = { readonly slug: string; readonly ink: BookInk; readonly box: DrawingBox };

type StorageShelf = { readonly frame: DrawingBox; readonly cells: readonly DrawingBox[] };

export const newestShelfFrame: DrawingBox = { left: 300, top: 424, width: 320, height: 24 };

const booksStart = 304;
const bookTop = 427;
const bookDepth = 18;
const bookGap = 1;
const cellIndexes = [0, 1, 2, 3] as const;

function planBookWidth(length: number): number {
  return 4 + 8 * bookThicknessOf(length);
}

export function smallShelfBookWidth(length: number): number {
  return 3 + 8 * bookThicknessOf(length);
}

export function planBooksOf(books: readonly Book[]): readonly PlanBook[] {
  return books.reduce<readonly PlanBook[]>((placed, book) => {
    const last = placed.at(-1)?.box;
    const left = last === undefined ? booksStart : last.left + last.width + bookGap;
    const box = { left, top: bookTop, width: planBookWidth(book.length), height: bookDepth };
    return placed.concat({ slug: book.slug, ink: bookInkOf(book.tags), box });
  }, []);
}

const sideShelf: StorageShelf = {
  frame: { left: 752, top: 436, width: 16, height: 140 },
  cells: cellIndexes.map((index) => ({ left: 754, top: 438 + 35 * index, width: 12, height: 31 })),
};

function windowShelf(left: number): StorageShelf {
  return {
    frame: { left, top: 657, width: 152, height: 16 },
    cells: cellIndexes.map((index) => ({ left: left + 2 + 38 * index, top: 659, width: 34, height: 12 })),
  };
}

const addedShelves: readonly StorageShelf[] = [windowShelf(610), windowShelf(204)];

export function storageOf(shelfCount: number): readonly StorageShelf[] {
  const fullShelves = shelfCount - 1;
  return [sideShelf, ...addedShelves].flatMap((shelf, index) => {
    const filled = shelf.cells.slice(0, Math.max(0, fullShelves - index * cellIndexes.length));
    return index > 0 && filled.length === 0 ? [] : [{ frame: shelf.frame, cells: filled }];
  });
}
