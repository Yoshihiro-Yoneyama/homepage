import { Link } from "react-router";
import { listedRooms } from "../model/planRooms";
import { FloorPlan } from "./FloorPlan";
import * as styles from "./HomePage.css";

export function HomePage() {
  return (
    <>
      <h1 className={styles.visuallyHidden}>ホーム</h1>
      <section className={styles.intro} aria-label="紹介">
        <p className={styles.tagline}>Backend engineer · Java / Spring Boot / React · Rennes, FR</p>
        <Link className={styles.primaryLink} to="/posts">
          最新の記事を読む
        </Link>
      </section>
      <FloorPlan />
      <nav className={styles.compactOnly} aria-label="部屋の一覧">
        <ul className={styles.roomList}>
          {listedRooms.map((room) => (
            <li key={room.path}>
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
