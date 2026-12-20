import { HomePage } from "@/pages/home";
import { SITE_NAME } from "@/shared/config";
import type { SiteHandle } from "@/widgets/site-layout";
import type { Route } from "./+types/home";

export const handle = { section: "home" } satisfies SiteHandle;

export function meta(_: Route.MetaArgs) {
  return [{ title: SITE_NAME }];
}

export default function Home() {
  return <HomePage />;
}
