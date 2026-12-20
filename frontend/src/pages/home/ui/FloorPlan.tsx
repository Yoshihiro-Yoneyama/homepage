import type { CSSProperties } from "react";
import { Link } from "react-router";
import { type PlanRoom, planRooms } from "../model/planRooms";
import { planSize } from "../model/planSize";
import * as styles from "./FloorPlan.css";
import { FloorPlanDrawing } from "./FloorPlanDrawing";

export function FloorPlan() {
  return (
    <section className={styles.figure} aria-label="平面図">
      <div className={styles.plan}>
        <FloorPlanDrawing />
        {planRooms.map((room) => (
          <RoomBox key={room.plate} room={room} />
        ))}
      </div>
      <p className={styles.legend}>凡例: 四角の部屋 = ページ(押すと中に入る) / 黄色の弧 = 扉(ページ同士のつながり)</p>
    </section>
  );
}

function RoomBox({ room }: { readonly room: PlanRoom }) {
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
  return (
    <Link className={`${styles.room} ${styles.linkedRoom}`} to={room.link.path} style={placement(room.box)}>
      {content}
    </Link>
  );
}

function placement(box: PlanRoom["box"]): CSSProperties {
  const percent = (value: number, whole: number) => `${(value / whole) * 100}%`;
  return {
    left: percent(box.left, planSize.width),
    top: percent(box.top, planSize.height),
    width: percent(box.width, planSize.width),
    height: percent(box.height, planSize.height),
  };
}
