import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/700.css";
import "@fontsource/noto-sans-jp/400.css";
import "@fontsource/noto-sans-jp/700.css";
import "@fontsource/noto-sans-jp/900.css";
import { QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Links, Meta, Outlet, Scripts, ScrollRestoration } from "react-router";
import { queryClient } from "@/shared/api";
import { SITE_NAME } from "@/shared/config";
import type { Route } from "./+types/root";
import appleTouchIcon from "./icons/apple-touch-icon.png";
import favicon from "./icons/favicon.png";
import { fallback } from "./styles/fallback.css";
import "./styles/global.css";

export function meta(_: Route.MetaArgs) {
  return [{ title: SITE_NAME }];
}

export function Layout({ children }: { readonly children: ReactNode }) {
  return (
    <html lang="ja">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" type="image/png" sizes="96x96" href={favicon} />
        <link rel="apple-touch-icon" href={appleTouchIcon} />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Outlet />
    </QueryClientProvider>
  );
}

export function HydrateFallback() {
  return <p className={fallback}>読み込んでいます</p>;
}

export function ErrorBoundary(_: Route.ErrorBoundaryProps) {
  return (
    <main>
      <p role="alert">ページを表示できませんでした。時間をおいて、もう一度開いてください。</p>
    </main>
  );
}
