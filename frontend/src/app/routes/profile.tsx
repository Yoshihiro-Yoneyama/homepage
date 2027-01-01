import { profileQuery } from "@/entities/profile";
import { ProfilePage } from "@/pages/profile";
import { hasProblemCode, queryClient } from "@/shared/api";
import { SITE_NAME } from "@/shared/config";
import type { SiteHandle } from "@/widgets/site-layout";
import type { Route } from "./+types/profile";

export const handle = { section: "entrance" } satisfies SiteHandle;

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
  return [{ title: `プロフィール | ${SITE_NAME}` }];
}

export default function Profile({ loaderData }: Route.ComponentProps) {
  return <ProfilePage profile={loaderData} />;
}
