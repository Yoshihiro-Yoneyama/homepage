import { type Book, bookInkOf } from "@/entities/post";
import { smallShelfBookWidth } from "../model/planShelf";
import * as styles from "./SmallShelf.css";

export function SmallShelf({ books }: { readonly books: readonly Book[] }) {
  return (
    <span className={styles.shelf} aria-hidden="true">
      {books.map((book) => (
        <span
          key={book.slug}
          className={styles.book[bookInkOf(book.tags)]}
          style={{ width: `${smallShelfBookWidth(book.length)}px` }}
          data-book={book.slug}
        />
      ))}
    </span>
  );
}
