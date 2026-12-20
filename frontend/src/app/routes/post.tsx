import { data } from "react-router";
import { type PublishedPost, publishedPostQuery } from "@/entities/post";
import { PostDetailPage } from "@/pages/post-detail";
import { hasProblemCode, queryClient } from "@/shared/api";
import { SITE_NAME } from "@/shared/config";
import type { SiteHandle } from "@/widgets/site-layout";
import type { Route } from "./+types/post";

export const handle = {
  section: "library",
  // Route data is untyped at the layout; it is undefined when this loader threw (a 404 post).
  crumb: (loaderData) => (loaderData as PublishedPost | undefined)?.title,
} satisfies SiteHandle;

export async function clientLoader({ params }: Route.ClientLoaderArgs) {
  try {
    return await queryClient.ensureQueryData(publishedPostQuery(params.slug));
  } catch (error) {
    if (hasProblemCode(error, "POST_NOT_FOUND")) {
      throw data(null, { status: 404 });
    }
    throw error;
  }
}

export function meta({ loaderData }: Route.MetaArgs) {
  // In SPA mode meta also runs while the first clientLoader is pending, so loaderData can be undefined despite its type.
  const post: PublishedPost | undefined = loaderData;
  return post === undefined ? [] : [{ title: `${post.title} | ${SITE_NAME}` }];
}

export default function Post({ loaderData }: Route.ComponentProps) {
  return <PostDetailPage post={loaderData} />;
}
