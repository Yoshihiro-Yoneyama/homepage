import { HomePage } from "@/pages/home";
import type { Route } from "./+types/home";

export function meta(_: Route.MetaArgs) {
  return [{ title: "homepage" }];
}

export default function Home() {
  return <HomePage />;
}
