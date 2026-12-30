import { useShelf } from "@/entities/post";
import { visuallyHidden } from "@/shared/ui";
import { SheetFrame } from "@/widgets/site-layout";
import { FloorPlan } from "./FloorPlan";
import * as styles from "./HomePage.css";
import { Introduction } from "./Introduction";
import { LatestPosts } from "./LatestPosts";
import { WorkRequest } from "./WorkRequest";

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
        <Introduction />
        <LatestPosts />
        <WorkRequest />
      </SheetFrame>
    </>
  );
}
