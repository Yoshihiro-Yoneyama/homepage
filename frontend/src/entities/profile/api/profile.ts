import { $api, type components } from "@/shared/api";

export type Profile = components["schemas"]["ProfileResponse"];

export function profileQuery() {
  return $api.queryOptions("get", "/api/profile");
}
