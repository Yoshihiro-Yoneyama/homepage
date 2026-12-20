import { type CSSProperties, type MouseEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { motionAllowed } from "@/shared/theme";
import { type PlanRoom, planRooms } from "../model/planRooms";
import { planSize } from "../model/planSize";
import * as styles from "./FloorPlan.css";
import { FloorPlanDrawing } from "./FloorPlanDrawing";

type Zoom = { readonly path: string; readonly transformOrigin: string } | null;

const zoomMs = 420;

export function FloorPlan() {
  const navigate = useNavigate();
  const [zoom, setZoom] = useState<Zoom>(null);

  useEffect(() => {
    if (zoom === null) {
      return;
    }
    const timer = setTimeout(() => navigate(zoom.path), zoomMs);
    return () => clearTimeout(timer);
  }, [zoom, navigate]);

  function enter(event: MouseEvent<HTMLAnchorElement>, room: PlanRoom, path: string) {
    if (!isPlainPrimaryClick(event) || !window.matchMedia?.(motionAllowed).matches) {
      return;
    }
    event.preventDefault();
    setZoom((current) => current ?? { path, transformOrigin: centreOf(room.box) });
  }

  return (
    <section className={styles.figure} aria-label="平面図" aria-busy={zoom === null ? undefined : true}>
      <div
        className={zoom === null ? styles.plan : `${styles.plan} ${styles.zooming}`}
        style={zoom === null ? undefined : { transformOrigin: zoom.transformOrigin }}
      >
        <FloorPlanDrawing />
        {planRooms.map((room) => (
          <RoomBox key={room.plate} room={room} onEnter={enter} />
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
  readonly onEnter: (event: MouseEvent<HTMLAnchorElement>, room: PlanRoom, path: string) => void;
}) {
  const content = (
    <>
      <span className={styles.plate}>{room.plate}</span>
      <span className={styles.title}>{room.title}</span>
      {room.lead !== undefined && <span className={styles.lead}>{room.lead}</span>}
      <span className={styles.body}>
        {room.body.flatMap((line, index) => (index === 0 ? [line] : [<br key={line} />, line]))}
      </span>
      {room.link !== undefined && <span className={styles.hint}>{room.link.hint}</span>}
    </>
  );
  if (room.link === undefined) {
    return (
      <div className={styles.room} style={placement(room.box)}>
        {content}
      </div>
    );
  }
  const { path } = room.link;
  return (
    <Link
      className={`${styles.room} ${styles.linkedRoom}`}
      to={path}
      style={placement(room.box)}
      onClick={(event) => onEnter(event, room, path)}
    >
      {content}
    </Link>
  );
}

function isPlainPrimaryClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return event.button === 0 && !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
}

function percent(value: number, whole: number): string {
  return `${(value / whole) * 100}%`;
}

function placement(box: PlanRoom["box"]): CSSProperties {
  return {
    left: percent(box.left, planSize.width),
    top: percent(box.top, planSize.height),
    width: percent(box.width, planSize.width),
    height: percent(box.height, planSize.height),
  };
}

function centreOf(box: PlanRoom["box"]): string {
  return `${percent(box.left + box.width / 2, planSize.width)} ${percent(box.top + box.height / 2, planSize.height)}`;
}
