import { useLocation } from "react-router";
import { librarySearchOf, type PublishedPost, TagList } from "@/entities/post";
import { formatDate } from "@/shared/lib";
import { Markdown } from "@/shared/ui";
import { Sheet } from "@/widgets/site-layout";
import * as styles from "./PostDetailPage.css";

export function PostDetailPage({ post }: { readonly post: PublishedPost }) {
  const { state } = useLocation();
  const updated = formatDate(post.updatedAt) > formatDate(post.firstPublishedAt);
  return (
    <Sheet
      label={`${post.slug} — DETAIL`}
      back="library"
      backSearch={librarySearchOf(state)}
      title={post.title}
      column="reading"
    >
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
        {post.tags.length > 0 && (
          <div>
            <TagList tags={post.tags} />
          </div>
        )}
      </div>
      <Markdown source={post.body} />
    </Sheet>
  );
}
