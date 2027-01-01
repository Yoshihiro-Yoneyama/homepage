import type { ReactNode } from "react";
import { Link } from "react-router";
import { type SectionId, sectionOf } from "../model/sections";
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

type PageProps = {
  readonly label: string;
  readonly back: SectionId;
  readonly backSearch?: string;
  readonly title: ReactNode;
  readonly children: ReactNode;
};

export type SheetProps = PageProps & {
  readonly eyebrow?: string;
  readonly titleStyle?: keyof typeof styles.title;
};

export function Sheet({ label, back, backSearch = "", eyebrow, title, titleStyle = "document", children }: SheetProps) {
  return (
    <SheetFrame label={label} lead={<BackLink to={back} search={backSearch} />}>
      <div className={styles.body}>
        {eyebrow !== undefined && <p className={styles.eyebrow}>{eyebrow}</p>}
        <h1 className={styles.title[titleStyle]}>{title}</h1>
        {children}
      </div>
    </SheetFrame>
  );
}

export type ReadingSheetProps = PageProps & { readonly aside?: ReactNode };

export function ReadingSheet({ label, back, backSearch = "", title, aside, children }: ReadingSheetProps) {
  return (
    <SheetFrame label={label} lead={<BackLink to={back} search={backSearch} />}>
      <div className={aside === undefined ? styles.reading.alone : styles.reading.besideAside}>
        <h1 className={styles.title.document}>{title}</h1>
        <div className={styles.readingText}>{children}</div>
        {aside !== undefined && <div className={styles.aside}>{aside}</div>}
      </div>
    </SheetFrame>
  );
}

function BackLink({ to, search }: { readonly to: SectionId; readonly search: string }) {
  const section = sectionOf(to);
  return (
    <Link className={styles.back} to={`${section.path}${search}`}>
      <span aria-hidden="true">←</span>
      {section.room}に戻る
    </Link>
  );
}
