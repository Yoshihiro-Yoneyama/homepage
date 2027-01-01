import { useShelf } from "@/entities/post";
import { SheetFrame } from "@/widgets/site-layout";
import { FloorPlan } from "./FloorPlan";
import { Introduction } from "./Introduction";
import { LatestPosts } from "./LatestPosts";
import { TitleBlock } from "./TitleBlock";
import { WorkRequest } from "./WorkRequest";

export function HomePage() {
  const shelf = useShelf({ number: undefined, tag: undefined });
  return (
    <SheetFrame top={<TitleBlock />}>
      <FloorPlan shelf={shelf.data} />
      <Introduction />
      <LatestPosts />
      <WorkRequest />
    </SheetFrame>
  );
}
