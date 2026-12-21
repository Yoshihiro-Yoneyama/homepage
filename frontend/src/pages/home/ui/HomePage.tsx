import { useState } from "react";
import { Link } from "react-router";
import { visuallyHidden } from "@/shared/ui";
import { sectionOf } from "@/widgets/site-layout";
import { listedRooms } from "../model/planRooms";
import { FloorPlan } from "./FloorPlan";
import * as styles from "./HomePage.css";

export function HomePage() {
  const [listView, setListView] = useState(false);
  return (
    <>
      <h1 className={visuallyHidden}>ホーム</h1>
      <section className={styles.intro} aria-label="紹介">
        <p className={styles.tagline}>Backend engineer · Java / Spring Boot / React · Rennes, FR</p>
        <div className={styles.actions}>
          <Link className={styles.primaryLink} to={sectionOf("library").path}>
            最新の記事を読む
          </Link>
          <button type="button" className={styles.viewToggle} onClick={() => setListView((current) => !current)}>
            {listView ? "平面図で見る" : "一覧で見る"}
          </button>
        </div>
      </section>
      {!listView && <FloorPlan />}
      <nav className={listView ? undefined : styles.compactOnly} aria-label="部屋の一覧">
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
    </>
  );
}
