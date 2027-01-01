import * as styles from "./TechStackTable.css";

export type TechStackRow = {
  readonly label: string;
  readonly value: string;
};

export function TechStackTable({ rows }: { readonly rows: readonly TechStackRow[] }) {
  return (
    <dl className={styles.table}>
      {rows.map((row) => (
        <div key={row.label} className={styles.row}>
          <dt className={styles.label}>{row.label}</dt>
          <dd className={styles.value}>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
