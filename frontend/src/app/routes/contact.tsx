import { profileQuery } from "@/entities/profile";
import { ContactPage } from "@/pages/contact";
import { hasProblemCode, queryClient } from "@/shared/api";
import { SITE_NAME } from "@/shared/config";
import type { SiteHandle } from "@/widgets/site-layout";
import type { Route } from "./+types/contact";

export const handle = { section: "contact" } satisfies SiteHandle;

// The contact links are the profile's links, so the post box reads the profile.
export async function clientLoader() {
  try {
    return await queryClient.ensureQueryData(profileQuery());
  } catch (error) {
    if (hasProblemCode(error, "PROFILE_NOT_FOUND")) {
      return null;
    }
    throw error;
  }
}

export function meta(_: Route.MetaArgs) {
  return [{ title: `お問い合わせ | ${SITE_NAME}` }];
}

export default function Contact({ loaderData }: Route.ComponentProps) {
  return <ContactPage profile={loaderData} />;
}
