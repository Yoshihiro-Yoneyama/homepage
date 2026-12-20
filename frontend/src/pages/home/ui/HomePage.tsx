import { Link } from "react-router";
import * as styles from "./HomePage.css";

export function HomePage() {
  return (
    <>
      <h1 className={styles.visuallyHidden}>ホーム</h1>
      <section className={styles.intro} aria-label="紹介">
        <p className={styles.tagline}>Backend engineer · Java / Spring Boot / React · Rennes, FR</p>
        <Link className={styles.primaryLink} to="/posts">
          最新の記事を読む
        </Link>
      </section>
    </>
  );
}
