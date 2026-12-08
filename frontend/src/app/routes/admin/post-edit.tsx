import { AdminPostEditPage } from "@/pages/admin-post-edit";
import type { Route } from "./+types/post-edit";

export default function AdminPostEdit({ params }: Route.ComponentProps) {
  return <AdminPostEditPage key={params.id} id={params.id} />;
}
