import { Link } from "react-router";
import { Sheet, sectionOf } from "@/widgets/site-layout";
import * as styles from "./NotFoundPage.css";

export function NotFoundPage() {
  return (
    <Sheet title="ページが見つかりません">
      <p className={styles.text}>URLが違うか、記事を取り下げたのかもしれません。</p>
      <ul className={styles.links}>
        <li>
          <Link className={styles.link} to={sectionOf("library").path}>
            記事の一覧
          </Link>
        </li>
        <li>
          <Link className={styles.link} to={sectionOf("home").path}>
            ホーム
          </Link>
        </li>
      </ul>
    </Sheet>
  );
}
