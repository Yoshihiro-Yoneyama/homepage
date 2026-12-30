import type { BookSize } from "@/entities/post";

export const booksPerTier = 8;

export const spineGap = 2;

export const tierHeight = 190;

export const pullDistance = 9;

export const titleSize = 13;

export const titleMargin = 9;

export const spineHeights: Readonly<Record<BookSize, number>> = { short: 165, medium: 173, tall: 181 };
