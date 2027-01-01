import type { ReactNode } from "react";
import { Link } from "react-router";
import { type SectionId, sectionOf } from "../model/sections";
import * as styles from "./Sheet.css";

export type SheetFrameProps = {
  readonly top: ReactNode;
  readonly children: ReactNode;
};

export function SheetFrame({ top, children }: SheetFrameProps) {
  return (
    <div className={styles.sheet}>
      {top}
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
  readonly column?: "full" | "reading";
};

export function Sheet({
  label,
  back,
  backSearch = "",
  eyebrow,
  title,
  titleStyle = "document",
  column = "full",
  children,
}: SheetProps) {
  return (
    <SheetFrame top={<Bar label={label} back={back} backSearch={backSearch} />}>
      <div className={column === "reading" ? styles.reading.alone : styles.body}>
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
    <SheetFrame top={<Bar label={label} back={back} backSearch={backSearch} />}>
      <div className={aside === undefined ? styles.reading.alone : styles.reading.besideAside}>
        <h1 className={styles.title.document}>{title}</h1>
        <div className={styles.readingText}>{children}</div>
        {aside !== undefined && <div className={styles.aside}>{aside}</div>}
      </div>
    </SheetFrame>
  );
}

function Bar({ label, back, backSearch }: Required<Pick<PageProps, "label" | "back" | "backSearch">>) {
  const section = sectionOf(back);
  return (
    <div className={styles.bar}>
      <div className={styles.lead}>
        <Link className={styles.back} to={`${section.path}${backSearch}`}>
          <span aria-hidden="true">←</span>
          {section.room}に戻る
        </Link>
      </div>
      <span className={styles.label}>{label}</span>
    </div>
  );
}
