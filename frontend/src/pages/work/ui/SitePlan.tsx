import { type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, useEffect, useRef, useState } from "react";
import { type Marker, markerName, markers, sitePlanSize } from "../model/sitePlan";
import * as styles from "./SitePlan.css";
import { SitePlanDrawing } from "./SitePlanDrawing";

export function SitePlan() {
  const [openMarker, setOpenMarker] = useState<number | null>(null);
  const markerList = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (openMarker === null) {
      return;
    }
    function closeOnPressElsewhere(event: PointerEvent) {
      if (!(event.target instanceof Node && markerList.current?.contains(event.target))) {
        setOpenMarker(null);
      }
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenMarker(null);
      }
    }
    document.addEventListener("pointerdown", closeOnPressElsewhere);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnPressElsewhere);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [openMarker]);

  function openWhenTabbedInto(event: ReactKeyboardEvent<HTMLButtonElement>, marker: Marker) {
    if (event.key === "Tab") {
      setOpenMarker(marker.number);
    }
  }

  return (
    <figure className={styles.figure}>
      <div className={styles.plan}>
        <SitePlanDrawing />
        <ul ref={markerList} className={styles.markerOverlay}>
          {markers.map((marker) => (
            <li key={marker.number} className={styles.markerItem} style={position(marker)}>
              <button
                type="button"
                className={styles.marker}
                aria-label={markerName(marker)}
                aria-expanded={openMarker === marker.number}
                aria-controls={tipId(marker)}
                onKeyUp={(event) => openWhenTabbedInto(event, marker)}
                onBlur={() => setOpenMarker((current) => (current === marker.number ? null : current))}
                onClick={() => setOpenMarker((current) => (current === marker.number ? null : marker.number))}
              >
                {marker.number}
              </button>
              <span id={tipId(marker)} className={styles.tip} style={tipTowardWiderSide(marker)} aria-hidden="true">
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

function tipTowardWiderSide(marker: Marker): CSSProperties {
  const { x } = percentOf(marker);
  return x < 50 ? { left: 0, maxWidth: `calc(${100 - x}cqw - 4px)` } : { right: 0, maxWidth: `calc(${x}cqw - 4px)` };
}
