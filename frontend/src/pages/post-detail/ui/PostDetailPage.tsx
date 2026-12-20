import { Link } from "react-router";
import { type PublishedPost, TagList } from "@/entities/post";
import { formatDate } from "@/shared/lib";
import { Markdown } from "@/shared/ui";
import * as styles from "./PostDetailPage.css";

export function PostDetailPage({ post }: { readonly post: PublishedPost }) {
  const updated = formatDate(post.updatedAt) > formatDate(post.firstPublishedAt);
  return (
    <article className={styles.article}>
      <Link className={styles.back} to="/posts">
        ← 記事の一覧
      </Link>
      <h1 className={styles.title}>{post.title}</h1>
      <div className={styles.meta}>
        <span>
          <time className={styles.time} dateTime={post.firstPublishedAt}>
            {formatDate(post.firstPublishedAt)}
          </time>{" "}
          公開
        </span>
        {updated && (
          <span>
            <time className={styles.time} dateTime={post.updatedAt}>
              {formatDate(post.updatedAt)}
            </time>{" "}
            更新
          </span>
        )}
        <TagList tags={post.tags} />
      </div>
      <Markdown source={post.body} />
    </article>
  );
}
