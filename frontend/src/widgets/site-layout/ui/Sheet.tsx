import type { ReactNode } from "react";
import * as styles from "./Sheet.css";

export type SheetFrameProps = { readonly children: ReactNode };

export function SheetFrame({ children }: SheetFrameProps) {
  return <div className={styles.sheet}>{children}</div>;
}

export type SheetProps = {
  readonly title: ReactNode;
  readonly children: ReactNode;
};

export function Sheet({ title, children }: SheetProps) {
  return (
    <SheetFrame>
      <div className={styles.body}>
        <h1 className={styles.title}>{title}</h1>
        {children}
      </div>
    </SheetFrame>
  );
}

export type ReadingSheetProps = SheetProps & { readonly aside?: ReactNode };

export function ReadingSheet({ title, aside, children }: ReadingSheetProps) {
  return (
    <SheetFrame>
      <div className={aside === undefined ? styles.reading.alone : styles.reading.besideAside}>
        <h1 className={styles.title}>{title}</h1>
        <div className={styles.readingText}>{children}</div>
        {aside !== undefined && <div className={styles.aside}>{aside}</div>}
      </div>
    </SheetFrame>
  );
}
