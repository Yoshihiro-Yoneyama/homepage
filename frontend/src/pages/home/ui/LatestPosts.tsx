import { useId } from "react";
import { Link } from "react-router";
import { type PublishedPostSummary, usePublishedPosts } from "@/entities/post";
import { formatDate } from "@/shared/lib";
import { visuallyHidden } from "@/shared/ui";
import { sectionOf } from "@/widgets/site-layout";
import { latestPostsOf } from "../model/latestPosts";
import { plateOf } from "../model/planRooms";
import { heading } from "./homeSection.css";
import * as styles from "./LatestPosts.css";

const library = sectionOf("library");

export function LatestPosts() {
  const headingId = useId();
  const posts = usePublishedPosts();

  return (
    <section className={styles.latest} aria-labelledby={headingId}>
      <div className={styles.head}>
        <h2 id={headingId} className={heading}>
          <span className={styles.plate} aria-hidden="true">
            {plateOf("library")}
          </span>
          最新の記事
        </h2>
        <Link className={styles.all} to={library.path}>
          <span aria-hidden="true">→</span>
          記事の一覧
        </Link>
      </div>
      {posts.isPending ? (
        <p className={styles.status}>読み込んでいます</p>
      ) : posts.isError ? (
        <p role="alert">記事を読み込めませんでした。時間をおいて、もう一度開いてください。</p>
      ) : (
        <LatestTable posts={latestPostsOf(posts.data.pages)} />
      )}
    </section>
  );
}

function LatestTable({ posts }: { readonly posts: readonly PublishedPostSummary[] }) {
  if (posts.length === 0) {
    return <p className={styles.status}>まだ記事はありません</p>;
  }
  return (
    <div>
      <div className={styles.columns} aria-hidden="true">
        <span>DATE</span>
        <span>TITLE</span>
        <span>TAG</span>
      </div>
      <ol className={styles.rows} aria-label="最新の記事">
        {posts.map((post) => (
          <li key={post.slug} className={styles.row}>
            <span className={styles.date}>
              <span className={visuallyHidden}>公開日：</span>
              <time dateTime={post.firstPublishedAt}>{formatDate(post.firstPublishedAt)}</time>
            </span>
            <Link className={styles.title} to={`${library.path}/${encodeURIComponent(post.slug)}`}>
              {post.title}
            </Link>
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
