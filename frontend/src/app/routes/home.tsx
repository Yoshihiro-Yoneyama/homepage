import { HomePage } from "@/pages/home";
import { SITE_NAME } from "@/shared/config";
import type { Route } from "./+types/home";

export function meta(_: Route.MetaArgs) {
  return [{ title: SITE_NAME }];
}

export default function Home() {
  return <HomePage />;
}
