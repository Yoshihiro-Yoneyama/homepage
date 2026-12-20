import { Link, useSearchParams } from "react-router";
import { type PublishedPostSummary, TagList, usePublishedPosts } from "@/entities/post";
import { formatDate } from "@/shared/lib";
import * as styles from "./PostListPage.css";

export function PostListPage() {
  const [searchParams] = useSearchParams();
  const tag = searchParams.get("tag") ?? undefined;
  const posts = usePublishedPosts(tag);

  return (
    <>
      {tag === undefined ? <h1 className={styles.visuallyHidden}>記事の一覧</h1> : <TagFilter tag={tag} />}
      {posts.isPending ? (
        <p className={styles.status}>読み込んでいます</p>
      ) : posts.isError ? (
        <p role="alert">記事を読み込めませんでした。時間をおいて、もう一度開いてください。</p>
      ) : (
        <>
          <PostLog posts={posts.data.pages.flatMap((page) => page.posts)} />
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
    </>
  );
}

function TagFilter({ tag }: { readonly tag: string }) {
  return (
    <div className={styles.filter}>
      <h1 className={styles.filterHeading}>
        タグ <span className={styles.filterTag}>#{tag}</span> の記事
      </h1>
      <Link className={styles.filterClear} to="/posts">
        すべての記事を見る
      </Link>
    </div>
  );
}

function PostLog({ posts }: { readonly posts: readonly PublishedPostSummary[] }) {
  if (posts.length === 0) {
    return <p className={styles.status}>まだ記事はありません</p>;
  }
  return (
    <ol className={styles.log} aria-label="記事">
      {posts.map((post) => (
        <li key={post.slug} className={styles.entry}>
          <time className={styles.date} dateTime={post.firstPublishedAt}>
            {formatDate(post.firstPublishedAt)}
          </time>
          <div className={styles.body}>
            <Link className={styles.title} to={`/posts/${encodeURIComponent(post.slug)}`}>
              {post.title}
            </Link>
            <div className={styles.tags}>
              <TagList tags={post.tags} />
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
