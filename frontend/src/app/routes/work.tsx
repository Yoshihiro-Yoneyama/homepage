import { WorkPage } from "@/pages/work";
import { SITE_NAME } from "@/shared/config";
import { type SiteHandle, sectionOf } from "@/widgets/site-layout";
import type { Route } from "./+types/work";

export const handle = { section: "workshop" } satisfies SiteHandle;

export function meta(_: Route.MetaArgs) {
  return [{ title: `${sectionOf("workshop").room} | ${SITE_NAME}` }];
}

export default function Work() {
  return <WorkPage />;
}
