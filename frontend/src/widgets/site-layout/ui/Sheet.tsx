import type { ReactNode } from "react";
import { Link } from "react-router";
import { backLinkLabel, type SectionId, sectionOf } from "../model/sections";
import * as styles from "./Sheet.css";

export type SheetProps = {
  readonly label: string;
  readonly back: SectionId;
  readonly title: ReactNode;
  readonly children: ReactNode;
};

export function Sheet({ label, back, title, children }: SheetProps) {
  const backTo = sectionOf(back);
  return (
    <div className={styles.sheet}>
      <div className={styles.bar}>
        <Link className={styles.back} to={backTo.path}>
          <span aria-hidden="true">← </span>
          {backLinkLabel(backTo)}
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
