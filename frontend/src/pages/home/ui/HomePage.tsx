import { Link } from "react-router";
import { visuallyHidden } from "@/shared/ui";
import { SheetFrame } from "@/widgets/site-layout";
import { listedRooms } from "../model/planRooms";
import { FloorPlan } from "./FloorPlan";
import * as styles from "./HomePage.css";
import { LatestPosts } from "./LatestPosts";

export function HomePage() {
  return (
    <>
      <h1 className={visuallyHidden}>ホーム</h1>
      <SheetFrame
        label="SHEET A-100 — 1F PLAN / S=1:100"
        lead={<p className={styles.tagline}>Software Engineer · Java / Spring Boot / React · Rennes, FR</p>}
      >
        <FloorPlan />
        <nav className={styles.compactOnly} aria-label="部屋の一覧">
          <ul className={styles.roomList}>
            {listedRooms.map((room) => (
              <li key={room.plate}>
                <Link className={styles.room} to={room.path}>
                  <span className={styles.plate}>{room.plate}</span> <span>{room.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <LatestPosts />
      </SheetFrame>
    </>
  );
}
