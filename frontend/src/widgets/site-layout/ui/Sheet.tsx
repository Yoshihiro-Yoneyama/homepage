import type { ReactNode } from "react";
import { Link } from "react-router";
import * as styles from "./Sheet.css";

export type SheetProps = {
  readonly label: string;
  readonly back: { readonly to: string; readonly label: string };
  readonly title: ReactNode;
  readonly children: ReactNode;
};

export function Sheet({ label, back, title, children }: SheetProps) {
  return (
    <div className={styles.sheet}>
      <div className={styles.bar}>
        <Link className={styles.back} to={back.to}>
          <span aria-hidden="true">← </span>
          {back.label}
        </Link>
        <span className={styles.label}>{label}</span>
      </div>
      <div className={styles.body}>
        <h1 className={styles.title}>{title}</h1>
        {children}
      </div>
    </div>
  );
}
