import { WorkPage } from "@/pages/work";
import { SITE_NAME } from "@/shared/config";
import { type SiteHandle, sectionOf } from "@/widgets/site-layout";
import type { Route } from "./+types/work";

export const handle = { section: "atelier" } satisfies SiteHandle;

export function meta(_: Route.MetaArgs) {
  return [{ title: `${sectionOf("atelier").room} | ${SITE_NAME}` }];
}

export default function Work() {
  return <WorkPage />;
}
