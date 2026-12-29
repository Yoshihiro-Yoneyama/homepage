import { loadPublisher } from "@/entities/publisher";
import { LegalPage } from "@/pages/legal";
import { SITE_NAME } from "@/shared/config";
import type { SiteHandle } from "@/widgets/site-layout";
import type { Route } from "./+types/legal";

export const handle = { footerPage: "legal" } satisfies SiteHandle;

export async function clientLoader() {
  return await loadPublisher();
}

export function meta(_: Route.MetaArgs) {
  return [{ title: `運営者情報 | ${SITE_NAME}` }, { name: "robots", content: "noindex" }];
}

export default function Legal({ loaderData }: Route.ComponentProps) {
  return <LegalPage publisher={loaderData} />;
}
