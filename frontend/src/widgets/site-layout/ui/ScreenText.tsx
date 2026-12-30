import * as styles from "./ScreenText.css";

export function ScreenText({ wide, compact }: { readonly wide: string; readonly compact: string | undefined }) {
  return compact === undefined ? (
    wide
  ) : (
    <>
      <span className={styles.wide}>{wide}</span>
      <span className={styles.compact}>{compact}</span>
    </>
  );
}
