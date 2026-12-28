import { Link } from "react-router";
import { useShelf } from "@/entities/post";
import { visuallyHidden } from "@/shared/ui";
import { SheetFrame } from "@/widgets/site-layout";
import { planRooms } from "../model/planRooms";
import { FloorPlan } from "./FloorPlan";
import * as styles from "./HomePage.css";
import { LatestPosts } from "./LatestPosts";
import { SmallShelf } from "./SmallShelf";

export function HomePage() {
  const shelf = useShelf({ number: undefined, tag: undefined });
  return (
    <>
      <h1 className={visuallyHidden}>ホーム</h1>
      <SheetFrame
        label="SHEET A-100 — 1F PLAN / S=1:100"
        lead={<p className={styles.tagline}>Software Engineer · Rennes, FR</p>}
      >
        <FloorPlan shelf={shelf.data} />
        <nav className={styles.compactOnly} aria-label="部屋の一覧">
          <ul className={styles.roomList}>
            {planRooms.map((room) => (
              <li key={room.section}>
                <Link className={styles.room} to={room.path}>
                  <span className={styles.plate}>{room.plate}</span>{" "}
                  <span className={styles.roomTitle}>{room.title}</span>{" "}
                  <span className={styles.roomHint}>{room.hint}</span>
                  {room.section === "library" && <SmallShelf books={shelf.data?.books ?? []} />}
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
