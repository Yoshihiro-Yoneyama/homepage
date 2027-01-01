import { useShelf } from "@/entities/post";
import { visuallyHidden } from "@/shared/ui";
import { SheetFrame } from "@/widgets/site-layout";
import { FloorPlan } from "./FloorPlan";
import { Introduction } from "./Introduction";
import { LatestPosts } from "./LatestPosts";
import { WorkRequest } from "./WorkRequest";

export function HomePage() {
  const shelf = useShelf({ number: undefined, tag: undefined });
  return (
    <>
      <h1 className={visuallyHidden}>ホーム</h1>
      <SheetFrame>
        <Introduction />
        <FloorPlan shelf={shelf.data} />
        <LatestPosts />
        <WorkRequest />
      </SheetFrame>
    </>
  );
}
