import { AdminLoginPage } from "@/pages/admin-login";
import { SITE_NAME } from "@/shared/config";
import type { Route } from "./+types/login";

export function meta(_: Route.MetaArgs) {
  return [{ title: `ログイン | ${SITE_NAME} 管理` }, { name: "robots", content: "noindex" }];
}

export default function Login() {
  return <AdminLoginPage />;
}
