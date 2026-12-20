import { type CSSProperties, useEffect, useRef, useState } from "react";
import { type Marker, markerName, markers, sitePlanSize } from "../model/sitePlan";
import * as styles from "./SitePlan.css";
import { SitePlanDrawing } from "./SitePlanDrawing";

export function SitePlan() {
  // The marker whose explanation is open from a tap, a click or keyboard focus. Hovering shows one through CSS alone.
  const [shown, setShown] = useState<number | null>(null);
  const markerList = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (shown === null) {
      return;
    }
    function closeOnPressElsewhere(event: PointerEvent) {
      if (!(event.target instanceof Node && markerList.current?.contains(event.target))) {
        setShown(null);
      }
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setShown(null);
      }
    }
    document.addEventListener("pointerdown", closeOnPressElsewhere);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnPressElsewhere);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [shown]);

  return (
    <figure className={styles.figure}>
      <div className={styles.plan}>
        <SitePlanDrawing />
        <ul ref={markerList} className={styles.markers}>
          {markers.map((marker) => (
            <li key={marker.number} className={styles.markerItem} style={position(marker)}>
              <button
                type="button"
                className={styles.marker}
                aria-label={markerName(marker)}
                aria-expanded={shown === marker.number}
                aria-controls={tipId(marker)}
                // Tab's keyup lands on the element that keyboard focus just reached. A press focuses the marker too,
                // but there the click decides, so focus itself opens nothing.
                onKeyUp={(event) => {
                  if (event.key === "Tab") {
                    setShown(marker.number);
                  }
                }}
                onBlur={() => setShown((current) => (current === marker.number ? null : current))}
                onClick={() => setShown((current) => (current === marker.number ? null : marker.number))}
              >
                {marker.number}
              </button>
              <span id={tipId(marker)} className={styles.tip} style={tipPlacement(marker)} aria-hidden="true">
                <b className={styles.furnitureName}>{marker.furniture}</b> — {marker.meaning}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <figcaption className={styles.hint}>黄色の番号に触れると、家具が表す仕組みが出ます</figcaption>
    </figure>
  );
}

function tipId(marker: Marker): string {
  return `site-plan-marker-${marker.number}`;
}

function percentOf(marker: Marker) {
  return { x: (marker.x / sitePlanSize.width) * 100, y: (marker.y / sitePlanSize.height) * 100 };
}

function position(marker: Marker): CSSProperties {
  const { x, y } = percentOf(marker);
  return { left: `${x}%`, top: `${y}%` };
}

// The tip opens towards the wider side of the drawing and wraps before the drawing's edge,
// so it never pushes the page sideways on a narrow screen. cqw is a percent of the drawing's width.
function tipPlacement(marker: Marker): CSSProperties {
  const { x } = percentOf(marker);
  return x < 50 ? { left: 0, maxWidth: `calc(${100 - x}cqw - 4px)` } : { right: 0, maxWidth: `calc(${x}cqw - 4px)` };
}
