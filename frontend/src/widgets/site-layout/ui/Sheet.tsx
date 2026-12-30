import type { ReactNode } from "react";
import { Link } from "react-router";
import { backLinkLabel, type SectionId, sectionOf } from "../model/sections";
import * as styles from "./Sheet.css";

export type SheetFrameProps = {
  readonly lead: ReactNode;
  readonly label: string;
  readonly children: ReactNode;
};

export function SheetFrame({ lead, label, children }: SheetFrameProps) {
  return (
    <div className={styles.sheet}>
      <div className={styles.bar}>
        <div className={styles.lead}>{lead}</div>
        <span className={styles.label}>{label}</span>
      </div>
      {children}
    </div>
  );
}

export type SheetProps = {
  readonly label: string;
  readonly back: SectionId;
  readonly backSearch?: string;
  readonly title: ReactNode;
  readonly column?: keyof typeof styles.body;
  readonly children: ReactNode;
};

export function Sheet({ label, back, backSearch = "", title, column = "wide", children }: SheetProps) {
  const backTo = sectionOf(back);
  return (
    <SheetFrame
      label={label}
      lead={
        <Link className={styles.back} to={`${backTo.path}${backSearch}`}>
          <span aria-hidden="true">←</span>
          {backLinkLabel(backTo)}
        </Link>
      }
    >
      <div className={styles.body[column]}>
        <h1 className={styles.title}>{title}</h1>
        {children}
      </div>
    </SheetFrame>
  );
}
