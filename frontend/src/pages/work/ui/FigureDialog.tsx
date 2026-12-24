import { type MouseEvent, useEffect, useLayoutEffect, useRef, useState } from "react";
import { visuallyHidden } from "@/shared/ui";
import {
  centreOf,
  isWhole,
  toggledAt,
  type Viewport,
  wholeFigure,
  type Zoom,
  zoomedIn,
  zoomedOut,
} from "../model/figureZoom";
import type { Picture } from "../model/works";
import * as styles from "./FigureDialog.css";

export type FigureDialogProps = {
  readonly title: string;
  readonly picture: Picture;
  readonly onClose: () => void;
};

export function FigureDialog({ title, picture, onClose }: FigureDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(wholeFigure);

  useEffect(() => dialog.current?.showModal(), []);

  useLayoutEffect(() => {
    if (frame.current !== null) {
      frame.current.scrollLeft = zoom.scroll.x;
      frame.current.scrollTop = zoom.scroll.y;
    }
  }, [zoom]);

  function change(next: (level: number, viewport: Viewport) => Zoom) {
    if (frame.current !== null) {
      setZoom(next(zoom.level, viewportOf(frame.current)));
    }
  }

  function toggle(event: MouseEvent<HTMLButtonElement>) {
    const { clientX, clientY, detail } = event;
    const corner = frame.current?.getBoundingClientRect();
    change((level, viewport) => {
      const pressedByKeyboard = detail === 0;
      const point =
        pressedByKeyboard || corner === undefined
          ? centreOf(viewport)
          : { x: clientX - corner.left, y: clientY - corner.top };
      return toggledAt(point, level, viewport);
    });
  }

  return (
    <dialog ref={dialog} className={styles.dialog} aria-label={title} onClose={onClose}>
      <div className={styles.bar}>
        <div className={styles.zoomButtons}>
          <button type="button" className={styles.zoomButton} aria-label="縮小" onClick={() => change(zoomedOut)}>
            −
          </button>
          <button type="button" className={styles.zoomButton} aria-label="拡大" onClick={() => change(zoomedIn)}>
            ＋
          </button>
        </div>
        <button type="button" className={styles.close} onClick={() => dialog.current?.close()}>
          閉じる
        </button>
      </div>
      <p className={visuallyHidden}>{picture.alt}</p>
      <div ref={frame} className={styles.frame}>
        <button
          type="button"
          className={isWhole(zoom.level) ? styles.figure : `${styles.figure} ${styles.enlarged}`}
          style={{ width: `${zoom.level * 100}%` }}
          aria-label={isWhole(zoom.level) ? "押した所を拡大する" : "全体に戻す"}
          onClick={toggle}
        >
          <img className={styles.image} src={picture.src} alt="" />
        </button>
      </div>
      <p className={styles.hint}>見たい所を押すと拡大し、指で動かせます。もう一度押すと全体に戻ります</p>
    </dialog>
  );
}

function viewportOf(element: HTMLElement): Viewport {
  return {
    scroll: { x: element.scrollLeft, y: element.scrollTop },
    width: element.clientWidth,
    height: element.clientHeight,
  };
}
