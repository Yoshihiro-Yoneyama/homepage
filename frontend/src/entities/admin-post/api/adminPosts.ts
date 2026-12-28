import { keepPreviousData } from "@tanstack/react-query";
import { $api, type components, hasProblemCode } from "@/shared/api";
import { knownPosition } from "../model/position";

export type AdminPost = components["schemas"]["AdminPostResponse"];
export type AdminPostSummary = components["schemas"]["AdminPostSummaryResponse"];
export type PostStatus = AdminPost["status"];
export type ReadModelStatus = components["schemas"]["ReadModelResponse"]["status"];

const LAGGING_RETRY_LIMIT = 10;

export function useAdminPosts() {
  return $api.useInfiniteQuery(
    "get",
    "/api/admin/posts",
    { params: { query: { minPosition: knownPosition() } } },
    {
      staleTime: 0,
      pageParamName: "cursor",
      initialPageParam: null,
      getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    },
  );
}

export function useAdminPost(id: string) {
  return $api.useQuery(
    "get",
    "/api/admin/posts/{id}",
    { params: { path: { id }, query: { minPosition: knownPosition() } } },
    {
      staleTime: 0,
      placeholderData: keepPreviousData,
      retry: (failureCount, error) => hasProblemCode(error, "READ_MODEL_LAGGING") && failureCount < LAGGING_RETRY_LIMIT,
      retryDelay: 1000,
    },
  );
}

export function usePostReadModel(minPosition: number, enabled: boolean) {
  return $api.useQuery(
    "get",
    "/api/admin/read-models/posts",
    { params: { query: { minPosition } } },
    {
      enabled,
      refetchInterval: (query) => (query.state.data?.status === "LAGGING" ? 1500 : false),
    },
  );
}
