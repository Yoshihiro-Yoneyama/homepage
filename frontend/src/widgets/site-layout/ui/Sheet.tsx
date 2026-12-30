import type { ReactNode } from "react";
import { Link } from "react-router";
import { backLinkLabel, type SectionId, sectionOf } from "../model/sections";
import { ScreenText } from "./ScreenText";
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
  readonly children: ReactNode;
};

export function Sheet({ label, back, backSearch = "", title, children }: SheetProps) {
  return (
    <SheetFrame label={label} lead={<BackLink to={back} search={backSearch} />}>
      <div className={styles.body}>
        <h1 className={styles.title}>{title}</h1>
        {children}
      </div>
    </SheetFrame>
  );
}

export type ReadingSheetProps = SheetProps & { readonly aside?: ReactNode };

export function ReadingSheet({ label, back, backSearch = "", title, aside, children }: ReadingSheetProps) {
  return (
    <SheetFrame label={label} lead={<BackLink to={back} search={backSearch} />}>
      <div className={aside === undefined ? styles.reading.alone : styles.reading.besideAside}>
        <h1 className={styles.title}>{title}</h1>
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
      <ScreenText
        wide={backLinkLabel(section.room)}
        compact={section.compactRoom === undefined ? undefined : backLinkLabel(section.compactRoom)}
      />
    </Link>
  );
}
