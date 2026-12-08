import { isRouteErrorResponse, Outlet } from "react-router";
import { NotFoundPage } from "@/pages/not-found";
import { SITE_NAME } from "@/shared/config";
import { SiteLayout } from "@/widgets/site-layout";
import type { Route } from "./+types/site";

export function meta({ error }: Route.MetaArgs) {
  if (error === undefined) {
    return [];
  }
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  return [{ title: `${notFound ? "ページが見つかりません" : "表示できません"} | ${SITE_NAME}` }];
}

export default function Site() {
  return (
    <SiteLayout>
      <Outlet />
    </SiteLayout>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return (
    <SiteLayout>
      {isRouteErrorResponse(error) && error.status === 404 ? (
        <NotFoundPage />
      ) : (
        <p role="alert">ページを表示できませんでした。時間をおいて、もう一度開いてください。</p>
      )}
    </SiteLayout>
  );
}
