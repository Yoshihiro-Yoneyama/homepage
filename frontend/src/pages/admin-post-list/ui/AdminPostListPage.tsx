import { Link } from "react-router";
import { type AdminPostSummary, PostStatusLabel, ReadModelNotice, useAdminPosts } from "@/entities/admin-post";
import { formatDate } from "@/shared/lib";
import { Button, Notice } from "@/shared/ui";
import * as styles from "./AdminPostListPage.css";

export function AdminPostListPage() {
  const posts = useAdminPosts();

  return (
    <>
      <div className={styles.heading}>
        <h1 className={styles.title}>記事</h1>
        <Link className={styles.newPost} to="/admin/posts/new">
          新しい記事を書く
        </Link>
      </div>
      {posts.isPending ? (
        <p className={styles.status}>読み込んでいます</p>
      ) : posts.isError ? (
        <Notice tone="error">記事を読み込めませんでした。時間をおいて、もう一度開いてください。</Notice>
      ) : (
        <>
          <ReadModelNotice
            status={posts.data.pages[0]?.readModel.status ?? "CAUGHT_UP"}
            onReload={() => posts.refetch()}
          />
          <PostTable posts={posts.data.pages.flatMap((page) => page.posts)} />
          {posts.hasNextPage && (
            <div className={styles.more}>
              <Button variant="secondary" disabled={posts.isFetchingNextPage} onClick={() => posts.fetchNextPage()}>
                {posts.isFetchingNextPage ? "読み込んでいます" : "もっと見る"}
              </Button>
            </div>
          )}
        </>
      )}
    </>
  );
}

function PostTable({ posts }: { readonly posts: readonly AdminPostSummary[] }) {
  if (posts.length === 0) {
    return <p className={styles.status}>まだ記事はありません。「新しい記事を書く」から始めてください。</p>;
  }
  return (
    <table className={styles.table}>
      <thead className={styles.head}>
        <tr>
          <th className={styles.headerCell} scope="col">
            タイトル
          </th>
          <th className={styles.headerCell} scope="col">
            状態
          </th>
          <th className={styles.headerCell} scope="col">
            更新日
          </th>
        </tr>
      </thead>
      <tbody>
        {posts.map((post) => (
          <tr key={post.id} className={styles.row}>
            <td className={styles.titleCell}>
              <Link className={styles.postLink} to={`/admin/posts/${encodeURIComponent(post.id)}`}>
                {post.title}
              </Link>
              <span className={styles.slug}>/{post.slug}</span>
            </td>
            <td className={styles.cell}>
              <PostStatusLabel status={post.status} />
            </td>
            <td className={styles.cell}>
              <time className={styles.date} dateTime={post.updatedAt}>
                {formatDate(post.updatedAt)}
              </time>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
