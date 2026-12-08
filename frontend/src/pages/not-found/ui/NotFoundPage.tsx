import { Link } from "react-router";
import * as styles from "./NotFoundPage.css";

const TRACE = Array.from(
  { length: 6 },
  () => `Exception in thread "main" java.lang.NullPointerException: Cannot invoke "Post.title()" because "post" is null
\tat dev.yoneyama.homepage.PostPage.render(PostPage.java:42)
\tat dev.yoneyama.homepage.Router.resolve(Router.java:17)`,
).join("\n");

export function NotFoundPage() {
  return (
    <div className={styles.notFound}>
      <pre className={styles.trace} aria-hidden="true">
        {TRACE}
      </pre>
      <div className={styles.message}>
        <h1 className={styles.heading}>ページが見つかりません</h1>
        <p className={styles.text}>このページは、削除されたか、URL が変わった可能性があります。</p>
        <Link className={styles.link} to="/">
          記事の一覧へ戻る
        </Link>
      </div>
    </div>
  );
}
