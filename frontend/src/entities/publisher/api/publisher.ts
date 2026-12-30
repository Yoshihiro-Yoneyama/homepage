import { $api, type components, hasProblemCode, queryClient } from "@/shared/api";

export type Publisher = components["schemas"]["PublisherResponse"];

export function usePublisher() {
  return $api.useQuery("get", "/api/publisher");
}

export async function loadPublisher(): Promise<Publisher | null> {
  try {
    return await queryClient.ensureQueryData($api.queryOptions("get", "/api/publisher"));
  } catch (error) {
    if (hasProblemCode(error, "PUBLISHER_NOT_FOUND")) {
      return null;
    }
    throw error;
  }
}
