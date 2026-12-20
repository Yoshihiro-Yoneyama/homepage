import { PostListPage } from "@/pages/post-list";
import { SITE_NAME } from "@/shared/config";
import type { Route } from "./+types/posts";

export function meta({ location }: Route.MetaArgs) {
  const tag = new URLSearchParams(location.search).get("tag");
  return [{ title: tag === null ? `記事 | ${SITE_NAME}` : `#${tag} の記事 | ${SITE_NAME}` }];
}

export default function Posts() {
  return <PostListPage />;
}
