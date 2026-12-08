import { apiClient, forgetCsrfToken, hasProblemCode, rememberCsrfToken } from "@/shared/api";

export type AdminSession = "signed-in" | "signed-out";

export async function loadAdminSession(): Promise<AdminSession> {
  const { data, error } = await apiClient.GET("/api/admin/session");
  if (data !== undefined) {
    rememberCsrfToken(data);
    return "signed-in";
  }
  if (hasProblemCode(error, "AUTHENTICATION_REQUIRED")) {
    forgetCsrfToken();
    return "signed-out";
  }
  throw error;
}
