import { type MouseEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { boxCentre, boxPlacement } from "@/shared/lib";
import { motionAllowed } from "@/shared/theme";
import { type PlanRoom, planRooms } from "../model/planRooms";
import { planSize } from "../model/planSize";
import { navigateBeforeZoomEndsMs } from "../model/zoom";
import * as styles from "./FloorPlan.css";
import { FloorPlanDrawing } from "./FloorPlanDrawing";

type Zoom = { readonly path: string; readonly transformOrigin: string } | null;

export function FloorPlan() {
  const navigate = useNavigate();
  const [zoom, setZoom] = useState<Zoom>(null);

  useEffect(() => {
    if (zoom === null) {
      return;
    }
    const timer = setTimeout(() => navigate(zoom.path), navigateBeforeZoomEndsMs);
    return () => clearTimeout(timer);
  }, [zoom, navigate]);

  function enter(event: MouseEvent<HTMLAnchorElement>, room: PlanRoom) {
    if (!isPlainPrimaryClick(event) || !window.matchMedia?.(motionAllowed).matches) {
      return;
    }
    event.preventDefault();
    setZoom((current) => current ?? { path: room.path, transformOrigin: boxCentre(room.box, planSize) });
  }

  return (
    <section className={styles.figure} aria-label="平面図" aria-busy={zoom === null ? undefined : true}>
      <div
        className={zoom === null ? styles.plan : `${styles.plan} ${styles.zooming}`}
        style={zoom === null ? undefined : { transformOrigin: zoom.transformOrigin }}
      >
        <FloorPlanDrawing />
        {planRooms.map((room) => (
          <RoomBox key={room.section} room={room} onEnter={enter} />
        ))}
      </div>
      <p className={styles.legend}>凡例: 四角の部屋 = ページ(押すと中に入る) / 黄色の弧 = 扉(ページ同士のつながり)</p>
    </section>
  );
}

function RoomBox({
  room,
  onEnter,
}: {
  readonly room: PlanRoom;
  readonly onEnter: (event: MouseEvent<HTMLAnchorElement>, room: PlanRoom) => void;
}) {
  return (
    <Link
      className={styles.room}
      to={room.path}
      style={boxPlacement(room.box, planSize)}
      onClick={(event) => onEnter(event, room)}
    >
      <span className={styles.plate}>{room.plate}</span>
      <span className={styles.title}>{room.title}</span>
      <Lines className={styles.body} lines={room.body} />
      <span className={styles.hint}>→ {room.hint}</span>
    </Link>
  );
}

function Lines({ className, lines }: { readonly className: string; readonly lines: readonly string[] }) {
  if (lines.length === 0) {
    return null;
  }
  return (
    <span className={className}>
      {lines.flatMap((line, index) => (index === 0 ? [line] : [<br key={line} />, line]))}
    </span>
  );
}

function isPlainPrimaryClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return event.button === 0 && !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
}
