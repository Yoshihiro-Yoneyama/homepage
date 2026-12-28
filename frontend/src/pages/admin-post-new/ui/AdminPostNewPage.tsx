import { useNavigate } from "react-router";
import { rememberPosition } from "@/entities/admin-post";
import { EMPTY_POST, PostForm } from "@/features/post-form";
import { $api } from "@/shared/api";

export function AdminPostNewPage() {
  const navigate = useNavigate();
  const draft = $api.useMutation("post", "/api/admin/posts");
  return (
    <>
      <h1>新しい記事</h1>
      <PostForm
        postId={null}
        initialValues={EMPTY_POST}
        submitLabel="下書きとして保存する"
        onSubmit={async (body) => {
          const saved = await draft.mutateAsync({ body });
          rememberPosition(saved.position);
          navigate(`/admin/posts/${encodeURIComponent(saved.id)}`, { replace: true });
        }}
      />
    </>
  );
}
