import { NotFoundPage } from "@/pages/not-found";
import { SITE_NAME } from "@/shared/config";
import type { Route } from "./+types/not-found";

export function meta(_: Route.MetaArgs) {
  return [{ title: `ページが見つかりません | ${SITE_NAME}` }];
}

export default function NotFound() {
  return <NotFoundPage />;
}
