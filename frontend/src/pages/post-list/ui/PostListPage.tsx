import { Link, useSearchParams } from "react-router";
import { type PublishedPostSummary, usePublishedPosts } from "@/entities/post";
import { formatDate } from "@/shared/lib";
import { visuallyHidden } from "@/shared/ui";
import { roomHeading, Sheet, sectionOf } from "@/widgets/site-layout";
import { type TagChip, tagChipsOf } from "../model/tagChips";
import * as styles from "./PostListPage.css";

export function PostListPage() {
  const [searchParams] = useSearchParams();
  const tag = searchParams.get("tag") ?? undefined;
  const posts = usePublishedPosts(tag);
  const loaded = posts.data?.pages.flatMap((page) => page.posts) ?? [];

  return (
    <Sheet label="SHEET A-103 — LIBRARY / 図面リスト" back="home" title={roomHeading("library", "記事の一覧")}>
      <TagChips chips={tagChipsOf(loaded, tag)} />
      {posts.isPending ? (
        <p className={styles.status}>読み込んでいます</p>
      ) : posts.isError ? (
        <p role="alert">記事を読み込めませんでした。時間をおいて、もう一度開いてください。</p>
      ) : (
        <>
          <PostTable posts={loaded} />
          {posts.isFetchNextPageError && <p role="alert">続きを読み込めませんでした。もう一度押してください。</p>}
          {posts.hasNextPage && (
            <button
              className={styles.more}
              type="button"
              disabled={posts.isFetchingNextPage}
              onClick={() => posts.fetchNextPage()}
            >
              {posts.isFetchingNextPage ? "読み込んでいます" : "もっと見る"}
            </button>
          )}
        </>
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
            >
              {chip.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function PostTable({ posts }: { readonly posts: readonly PublishedPostSummary[] }) {
  if (posts.length === 0) {
    return <p className={styles.status}>まだ記事はありません</p>;
  }
  return (
    <div>
      <div className={styles.columns} aria-hidden="true">
        <span>SLUG</span>
        <span>TITLE</span>
        <span>DATE</span>
        <span>TAG</span>
      </div>
      <ol className={styles.rows} aria-label="記事">
        {posts.map((post) => (
          <li key={post.slug} className={styles.row}>
            <span className={styles.slug}>
              <span className={visuallyHidden}>slug：</span>
              {post.slug}
            </span>
            <Link className={styles.title} to={`${library.path}/${encodeURIComponent(post.slug)}`}>
              {post.title}
            </Link>
            <span className={styles.date}>
              <span className={visuallyHidden}>公開日：</span>
              <time dateTime={post.firstPublishedAt}>{formatDate(post.firstPublishedAt)}</time>
            </span>
            <span className={styles.tags}>
              {post.tags.length > 0 && <span className={visuallyHidden}>タグ：</span>}
              {post.tags.map((tag) => `#${tag}`).join(" ")}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
