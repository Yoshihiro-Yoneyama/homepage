import { type FocusEvent, type PointerEvent, type ReactNode, useCallback, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { type Book, bookInkOf, bookSizeOf, rememberLibrary, type Shelf, useShelf } from "@/entities/post";
import { formatDate } from "@/shared/lib";
import { visuallyHidden } from "@/shared/ui";
import { sectionOf } from "@/widgets/site-layout";
import { shelfSearchOf } from "../model/shelfLocation";
import { spineTitleOf, spineWidthOf } from "../model/spine";
import { hasFewBooks, tiersOf } from "../model/tiers";
import * as styles from "./Library.css";

const library = sectionOf("library");

const previousBookCount = 5;

type Selection = {
  readonly slug: string | undefined;
  readonly handlersOf: (book: Book) => {
    readonly onPointerEnter: (event: PointerEvent) => void;
    readonly onPointerLeave: () => void;
    readonly onFocus: (event: FocusEvent<HTMLElement>) => void;
    readonly onBlur: () => void;
  };
};

export function Library({ shelf, tag }: { readonly shelf: Shelf; readonly tag: string | undefined }) {
  const [pointed, setPointed] = useState<string | undefined>();
  const [focused, setFocused] = useState<string | undefined>();
  const shelfKey = `${tag ?? ""}/${shelf.number}`;
  const [selectingOn, setSelectingOn] = useState(shelfKey);
  if (selectingOn !== shelfKey) {
    setSelectingOn(shelfKey);
    setPointed(undefined);
    setFocused(undefined);
  }
  const selection: Selection = {
    slug: pointed ?? focused,
    handlersOf: (book) => ({
      onPointerEnter: (event) => setPointed(event.pointerType === "touch" ? undefined : book.slug),
      onPointerLeave: () => setPointed(undefined),
      onFocus: (event) => setFocused(event.target.matches(":focus-visible") ? book.slug : undefined),
      onBlur: () => setFocused(undefined),
    }),
  };
  const shelfNumber = useRef<HTMLSpanElement>(null);
  const keepFocusOnShelf = useCallback(
    (arrow: HTMLSpanElement | null) => () => {
      if (arrow?.parentElement === document.activeElement) {
        shelfNumber.current?.focus();
      }
    },
    [],
  );
  const pathOf = (number: number) => `${library.path}${shelfSearchOf({ tag, number, count: shelf.count })}`;

  if (shelf.number > shelf.count) {
    return (
      <p className={styles.status}>
        この棚はまだありません。<Link to={pathOf(shelf.count)}>いちばん新しい棚を見る</Link>
      </p>
    );
  }
  const previous = shelf.number > 1 ? shelf.number - 1 : undefined;
  const next = shelf.number < shelf.count ? shelf.number + 1 : undefined;
  const hasOtherShelves = shelf.count > 1;

  return (
    <div className={styles.library}>
      <div className={styles.shelfColumn}>
        {hasOtherShelves && (
          <nav className={styles.shelfNav} aria-label="棚を移る">
            {previous !== undefined && (
              <Link className={styles.previousShelf} to={pathOf(previous)} preventScrollReset>
                <span ref={keepFocusOnShelf} aria-hidden="true">
                  ←
                </span>
                前の棚
              </Link>
            )}
            <span ref={shelfNumber} className={styles.shelfNumber} tabIndex={-1}>
              棚 {shelf.number} / {shelf.count}
            </span>
            {next !== undefined && (
              <Link className={styles.nextShelf} to={pathOf(next)} preventScrollReset>
                次の棚
                <span ref={keepFocusOnShelf} aria-hidden="true">
                  →
                </span>
              </Link>
            )}
          </nav>
        )}
        <Bookcase books={shelf.books} selection={selection} />
      </div>
      <div>
        {shelf.books.length === 0 ? (
          <p className={styles.status}>まだ記事はありません</p>
        ) : (
          <BookList
            name="この棚の本"
            showsName={hasOtherShelves}
            books={shelf.books.toReversed()}
            selection={selection}
          />
        )}
        {previous !== undefined && hasFewBooks(shelf.books) && (
          <PreviousBooks number={previous} tag={tag} selection={selection} />
        )}
        {previous !== undefined && (
          <Link className={styles.olderShelf} to={pathOf(previous)}>
            <span ref={keepFocusOnShelf} aria-hidden="true">
              ←
            </span>
            前の棚の本をすべて見る
          </Link>
        )}
      </div>
    </div>
  );
}

function BookLink({
  book,
  selection,
  className,
  children,
  label,
}: {
  readonly book: Book;
  readonly selection: Selection;
  readonly className: string;
  readonly children: ReactNode;
  readonly label?: string;
}) {
  const { search } = useLocation();
  return (
    <Link
      className={className}
      to={`${library.path}/${encodeURIComponent(book.slug)}`}
      state={rememberLibrary(search)}
      aria-label={label}
      {...selection.handlersOf(book)}
    >
      {children}
    </Link>
  );
}

function coverOf(book: Book, selection: Selection): string {
  const cover = styles.cover[bookInkOf(book.tags)];
  return selection.slug === book.slug ? `${cover} ${styles.pulled}` : cover;
}

type BooksProps = { readonly books: readonly Book[]; readonly selection: Selection };

function Bookcase({ books, selection }: BooksProps) {
  return (
    <section className={styles.bookcase} aria-label="本棚">
      {tiersOf(books).map((tier) => (
        <ul key={tier.label} className={styles.tier} aria-label={tier.label}>
          {tier.books.map((book) => (
            <li
              key={book.slug}
              className={styles.slot[bookSizeOf(book.slug)]}
              style={{ width: spineWidthOf(book.length) }}
            >
              <BookLink book={book} selection={selection} className={styles.spine} label={book.title}>
                <span className={coverOf(book, selection)}>
                  <span className={styles.spineTitle}>{spineTitleOf(book.title)}</span>
                </span>
              </BookLink>
            </li>
          ))}
        </ul>
      ))}
    </section>
  );
}

type BookListProps = BooksProps & { readonly name: string; readonly showsName: boolean };

function BookList({ name, showsName, books, selection }: BookListProps) {
  return (
    <>
      {showsName && <h2 className={styles.listHeading}>{name}</h2>}
      <ol className={styles.rows} aria-label={name}>
        {books.map((book) => (
          <li key={book.slug} className={selection.slug === book.slug ? styles.rowSelected : styles.row}>
            <BookLink book={book} selection={selection} className={styles.rowTitle}>
              {book.title}
            </BookLink>
            <span className={styles.details}>
              <span>
                <span className={visuallyHidden}>公開日：</span>
                <time dateTime={book.firstPublishedAt}>{formatDate(book.firstPublishedAt)}</time>
              </span>
              {book.tags.length > 0 && (
                <span className={styles.tags}>
                  <span className={visuallyHidden}>タグ：</span>
                  {book.tags.map((tag) => `#${tag}`).join(" ")}
                </span>
              )}
            </span>
          </li>
        ))}
      </ol>
    </>
  );
}

function PreviousBooks({
  number,
  tag,
  selection,
}: {
  readonly number: number;
  readonly tag: string | undefined;
  readonly selection: Selection;
}) {
  const shelf = useShelf({ number, tag });
  return shelf.data === undefined ? null : (
    <BookList
      name="前の棚の新しい本"
      showsName
      books={shelf.data.books.slice(-previousBookCount).toReversed()}
      selection={selection}
    />
  );
}
