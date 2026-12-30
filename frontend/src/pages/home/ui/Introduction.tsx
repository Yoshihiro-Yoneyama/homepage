import { introduction } from "../model/introduction";
import * as styles from "./Introduction.css";

export function Introduction() {
  return (
    <section className={styles.introduction} aria-label="はじめに">
      <p className={styles.lead}>{introduction.lead}</p>
      <p className={styles.body}>{introduction.body}</p>
    </section>
  );
}
