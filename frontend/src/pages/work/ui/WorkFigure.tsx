import { useState } from "react";
import type { WorkFigure as Figure } from "../model/works";
import { FigureDialog } from "./FigureDialog";
import * as styles from "./WorkFigure.css";

export function WorkFigure({ title, figure }: { readonly title: string; readonly figure: Figure }) {
  const [open, setOpen] = useState(false);

  return (
    <figure className={styles.figure}>
      <figcaption className={styles.caption}>{figure.caption}</figcaption>
      <img className={styles.full} src={figure.full.src} alt={figure.full.alt} loading="lazy" />
      <img className={styles.compact} src={figure.compact.src} alt={figure.compact.alt} loading="lazy" />
      <button type="button" className={styles.open} onClick={() => setOpen(true)}>
        {figure.openLabel}
      </button>
      {open && <FigureDialog title={title} picture={figure.full} onClose={() => setOpen(false)} />}
    </figure>
  );
}
