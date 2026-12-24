import { Link } from "react-router";
import { visuallyHidden } from "@/shared/ui";
import { SheetFrame } from "@/widgets/site-layout";
import { introduction, planRooms } from "../model/planRooms";
import { FloorPlan } from "./FloorPlan";
import * as styles from "./HomePage.css";
import { LatestPosts } from "./LatestPosts";

export function HomePage() {
  return (
    <>
      <h1 className={visuallyHidden}>ホーム</h1>
      <SheetFrame
        label="SHEET A-100 — 1F PLAN / S=1:100"
        lead={<p className={styles.tagline}>Software Engineer · Rennes, FR</p>}
      >
        <FloorPlan />
        <div className={styles.compactOnly}>
          <p className={styles.introduction}>
            {introduction.map((line) => (
              <span key={line} className={styles.introductionLine}>
                {line}
              </span>
            ))}
          </p>
          <nav aria-label="部屋の一覧">
            <ul className={styles.roomList}>
              {planRooms.map((room) => (
                <li key={room.section}>
                  <Link className={styles.room} to={room.path}>
                    <span className={styles.plate}>{room.plate}</span>{" "}
                    <span className={styles.roomTitle}>{room.title}</span>{" "}
                    <span className={styles.roomHint}>{room.hint}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <LatestPosts />
      </SheetFrame>
    </>
  );
}
