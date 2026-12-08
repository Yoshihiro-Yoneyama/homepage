import { $api, type components } from "@/shared/api";

export type PublishedPostSummary = components["schemas"]["PublishedPostSummaryResponse"];
export type PublishedPost = components["schemas"]["PublishedPostResponse"];

export function usePublishedPosts(tag: string | undefined) {
  return $api.useInfiniteQuery(
    "get",
    "/api/posts",
    { params: { query: tag === undefined ? {} : { tag } } },
    {
      pageParamName: "cursor",
      initialPageParam: null,
      getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    },
  );
}

export function publishedPostQuery(slug: string) {
  return $api.queryOptions("get", "/api/posts/{slug}", { params: { path: { slug } } });
}
