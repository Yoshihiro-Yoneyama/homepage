import { loadPublisher } from "@/entities/publisher";
import { ContactPage } from "@/pages/contact";
import { SITE_NAME } from "@/shared/config";
import type { SiteHandle } from "@/widgets/site-layout";
import type { Route } from "./+types/contact";

export const handle = { section: "contact" } satisfies SiteHandle;

export async function clientLoader() {
  return await loadPublisher();
}

export function meta(_: Route.MetaArgs) {
  return [{ title: `お仕事のご相談 | ${SITE_NAME}` }];
}

export default function Contact({ loaderData }: Route.ComponentProps) {
  return <ContactPage publisher={loaderData} />;
}
