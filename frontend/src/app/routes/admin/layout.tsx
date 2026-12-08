import { Outlet, redirect } from "react-router";
import { loadAdminSession } from "@/entities/session";
import { SITE_NAME } from "@/shared/config";
import { Notice } from "@/shared/ui";
import { AdminLayout } from "@/widgets/admin-layout";
import type { Route } from "./+types/layout";

export async function clientLoader({ request }: Route.ClientLoaderArgs) {
  if ((await loadAdminSession()) === "signed-out") {
    const url = new URL(request.url);
    throw redirect(`/admin/login?${new URLSearchParams({ next: `${url.pathname}${url.search}` })}`);
  }
  return null;
}

export function meta(_: Route.MetaArgs) {
  return [{ title: `${SITE_NAME} 管理` }, { name: "robots", content: "noindex" }];
}

export default function Admin() {
  return (
    <AdminLayout>
      <Outlet />
    </AdminLayout>
  );
}

export function ErrorBoundary(_: Route.ErrorBoundaryProps) {
  return (
    <AdminLayout>
      <Notice tone="error">画面を表示できませんでした。時間をおいて、もう一度開いてください。</Notice>
    </AdminLayout>
  );
}
