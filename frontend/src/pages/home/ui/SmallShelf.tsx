import { type Book, bookInkOf, bookThicknessOf } from "@/entities/post";
import * as styles from "./SmallShelf.css";

export function SmallShelf({ books }: { readonly books: readonly Book[] }) {
  return (
    <span className={styles.shelf} aria-hidden="true">
      {books.map((book) => (
        <span
          key={book.slug}
          className={styles.book[bookInkOf(book.tags)]}
          style={{ width: `${3 + 8 * bookThicknessOf(book.length)}px` }}
          data-book={book.slug}
        />
      ))}
    </span>
  );
}
