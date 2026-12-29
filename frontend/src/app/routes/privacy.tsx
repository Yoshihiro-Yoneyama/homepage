import { loadPublisher } from "@/entities/publisher";
import { PrivacyPage } from "@/pages/privacy";
import { SITE_NAME } from "@/shared/config";
import type { SiteHandle } from "@/widgets/site-layout";
import type { Route } from "./+types/privacy";

export const handle = { footerPage: "privacy" } satisfies SiteHandle;

export async function clientLoader() {
  return await loadPublisher().catch(() => null);
}

export function meta(_: Route.MetaArgs) {
  return [{ title: `プライバシーポリシー | ${SITE_NAME}` }];
}

export default function Privacy({ loaderData }: Route.ComponentProps) {
  return <PrivacyPage publisher={loaderData} />;
}
