import type { ReactNode } from "react";
import * as styles from "./Sheet.css";

export type SheetFrameProps = { readonly children: ReactNode };

export function SheetFrame({ children }: SheetFrameProps) {
  return <div className={styles.sheet}>{children}</div>;
}

export type SheetProps = {
  readonly title: ReactNode;
  readonly titleSize?: keyof typeof styles.title;
  readonly children: ReactNode;
};

export function Sheet({ title, titleSize = "large", children }: SheetProps) {
  return (
    <SheetFrame>
      <div className={styles.body}>
        <h1 className={styles.title[titleSize]}>{title}</h1>
        {children}
      </div>
    </SheetFrame>
  );
}

export type ReadingSheetProps = Omit<SheetProps, "titleSize"> & { readonly aside?: ReactNode };

export function ReadingSheet({ title, aside, children }: ReadingSheetProps) {
  return (
    <SheetFrame>
      <div className={aside === undefined ? styles.reading.alone : styles.reading.besideAside}>
        <h1 className={styles.title.large}>{title}</h1>
        <div className={styles.readingText}>{children}</div>
        {aside !== undefined && <div className={styles.aside}>{aside}</div>}
      </div>
    </SheetFrame>
  );
}
