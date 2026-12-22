import type { PublishedPostSummary } from "@/entities/post";

export const latestPostCount = 5;

type PostPage = { readonly posts: readonly PublishedPostSummary[] };

export function latestPostsOf(pages: readonly PostPage[] | undefined): readonly PublishedPostSummary[] {
  return (pages ?? []).flatMap((page) => page.posts).slice(0, latestPostCount);
}
