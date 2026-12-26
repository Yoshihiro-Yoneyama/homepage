import { $api, type components } from "@/shared/api";

export type Profile = components["schemas"]["ProfileResponse"];
export type AdminProfile = components["schemas"]["AdminProfileResponse"];

export function profileQuery() {
  return $api.queryOptions("get", "/api/profile");
}

export function useAdminProfile() {
  return $api.useQuery("get", "/api/admin/profile", {}, { staleTime: 0, gcTime: 0 });
}
