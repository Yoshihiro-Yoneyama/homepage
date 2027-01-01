import * as styles from "./TitleBlock.css";

export function TitleBlock() {
  return (
    <dl className={styles.block}>
      <div className={styles.field}>
        <dt className={styles.label}>名称</dt>
        <dd className={styles.value}>
          <h1 className={styles.siteName}>米山佳宏のホームページ</h1>
        </dd>
      </div>
      <div className={styles.field}>
        <dt className={styles.label}>職種</dt>
        <dd className={styles.value}>ソフトウェアエンジニア</dd>
      </div>
      <div className={styles.field}>
        <dt className={styles.label}>場所</dt>
        <dd className={styles.value}>フランス</dd>
      </div>
    </dl>
  );
}
