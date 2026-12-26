import { $api, type components } from "@/shared/api";

export type AdminPublisher = components["schemas"]["AdminPublisherResponse"];

export function useAdminPublisher() {
  return $api.useQuery("get", "/api/admin/publisher", {}, { staleTime: 0, gcTime: 0 });
}
