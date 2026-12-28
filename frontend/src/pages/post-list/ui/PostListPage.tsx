import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useShelf } from "@/entities/post";
import { roomHeading, Sheet, sectionOf } from "@/widgets/site-layout";
import { shelfNumberOf } from "../model/shelfLocation";
import { type TagChip, tagChipsOf } from "../model/tagChips";
import { Library } from "./Library";
import * as styles from "./PostListPage.css";

export function PostListPage() {
  const [searchParams] = useSearchParams();
  const tag = searchParams.get("tag") ?? undefined;
  const shelf = useShelf({ number: shelfNumberOf(searchParams.get("shelf")), tag });
  const [tags, setTags] = useState<readonly string[]>([]);
  if (shelf.data !== undefined && shelf.data.tags !== tags) {
    setTags(shelf.data.tags);
  }

  return (
    <Sheet label="SHEET A-103 — LIBRARY / 本棚" back="home" title={roomHeading("library", "記事の一覧")}>
      <TagChips chips={tagChipsOf(tags, tag)} />
      {shelf.isPending ? (
        <p className={styles.status}>読み込んでいます</p>
      ) : shelf.isError ? (
        <p role="alert">記事を読み込めませんでした。時間をおいて、もう一度開いてください。</p>
      ) : (
        <Library shelf={shelf.data} tag={tag} />
      )}
    </Sheet>
  );
}

const library = sectionOf("library");

function TagChips({ chips }: { readonly chips: readonly TagChip[] }) {
  return (
    <nav aria-label="タグで絞り込む">
      <ul className={styles.chips}>
        {chips.map((chip) => (
          <li key={chip.label}>
            <Link
              className={chip.current ? styles.chipCurrent : styles.chip}
              to={chip.tag === undefined ? library.path : `${library.path}?${new URLSearchParams({ tag: chip.tag })}`}
              aria-current={chip.current ? "page" : undefined}
              preventScrollReset
            >
              {chip.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
