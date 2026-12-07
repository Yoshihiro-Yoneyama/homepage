import { $api } from "@/shared/api";
import * as styles from "./HomePage.css";

export function HomePage() {
  return (
    <main className={styles.page}>
      <h1>homepage</h1>
      <PublishedPosts />
    </main>
  );
}

function PublishedPosts() {
  const { data, isPending, isError } = $api.useQuery("get", "/api/posts");
  if (isPending) {
    return <p>読み込んでいます</p>;
  }
  if (isError) {
    return <p role="alert">記事を読み込めませんでした</p>;
  }
  if (data.posts.length === 0) {
    return <p>まだ記事はありません</p>;
  }
  return (
    <ul>
      {data.posts.map((post) => (
        <li key={post.slug}>{post.title}</li>
      ))}
    </ul>
  );
}
