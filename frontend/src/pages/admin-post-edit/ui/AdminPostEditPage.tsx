import { useState } from "react";
import { Link, useNavigate } from "react-router";
import {
  type AdminPost,
  forgetUnsavedPostsOf,
  type PostStatus,
  PostStatusLabel,
  ReadModelNotice,
  rememberPosition,
  useAdminPost,
} from "@/entities/admin-post";
import { PostForm, toPostFormValues } from "@/features/post-form";
import { $api, commandErrorMessage, entityTag, hasProblemCode } from "@/shared/api";
import { Button, Notice } from "@/shared/ui";
import * as styles from "./AdminPostEditPage.css";

export function AdminPostEditPage({ id }: { readonly id: string }) {
  const post = useAdminPost(id);
  const [generation, setGeneration] = useState(0);

  if (post.isPending) {
    return <p className={styles.status}>読み込んでいます</p>;
  }
  if (post.isError) {
    return (
      <Notice tone="error">
        {hasProblemCode(post.error, "POST_NOT_FOUND")
          ? "記事が見つかりません。"
          : hasProblemCode(post.error, "READ_MODEL_LAGGING")
            ? "保存した記事の反映を待っています。少しして読み込み直してください。"
            : "記事を読み込めませんでした。時間をおいて、もう一度開いてください。"}
      </Notice>
    );
  }
  const reload = async () => {
    await post.refetch();
    setGeneration((current) => current + 1);
  };
  return (
    <>
      <ReadModelNotice status={post.data.readModel.status} onReload={reload} />
      <PostEditor key={`${post.data.post.id}-${generation}`} post={post.data.post} onReload={reload} />
    </>
  );
}

function PostEditor({ post, onReload }: { readonly post: AdminPost; readonly onReload: () => Promise<void> }) {
  const navigate = useNavigate();
  const [version, setVersion] = useState(post.version);
  const [status, setStatus] = useState<PostStatus>(post.status);
  const [dirty, setDirty] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [failure, setFailure] = useState<string | undefined>();
  const params = { path: { id: post.id }, header: { "If-Match": entityTag(version) } };
  const edit = $api.useMutation("put", "/api/admin/posts/{id}");
  const publish = $api.useMutation("post", "/api/admin/posts/{id}/publish");
  const unpublish = $api.useMutation("post", "/api/admin/posts/{id}/unpublish");
  const remove = $api.useMutation("delete", "/api/admin/posts/{id}");
  const busy = publish.isPending || unpublish.isPending || remove.isPending;

  const showFailure = (error: unknown) => {
    setConflict(hasProblemCode(error, "VERSION_CONFLICT"));
    setFailure(commandErrorMessage(error));
  };
  const changeStatus = async (command: typeof publish | typeof unpublish, next: PostStatus) => {
    setFailure(undefined);
    try {
      const result = await command.mutateAsync({ params });
      rememberPosition(result.position);
      setVersion(result.version);
      setStatus(next);
    } catch (error) {
      showFailure(error);
    }
  };
  const deletePost = async () => {
    if (!window.confirm(`「${post.title}」を削除します。削除した記事は元に戻せません。`)) {
      return;
    }
    setFailure(undefined);
    try {
      const result = await remove.mutateAsync({ params });
      rememberPosition(result.position);
      forgetUnsavedPostsOf(post.id);
      navigate("/admin");
    } catch (error) {
      showFailure(error);
    }
  };

  return (
    <>
      <Link className={styles.back} to="/admin">
        ← 記事の一覧
      </Link>
      <div className={styles.heading}>
        <h1 className={styles.title}>記事を編集</h1>
        <PostStatusLabel status={status} />
      </div>
      {failure !== undefined && <Notice tone="error">{failure}</Notice>}
      {conflict && (
        <Notice tone="info">
          読み込み直したあと、残っている書きかけは「続きから書く」で戻せます。{" "}
          <Button variant="secondary" onClick={() => onReload()}>
            最新の内容を読み込み直す
          </Button>
        </Notice>
      )}
      {status === "DELETED" ? (
        <Notice tone="info">この記事は削除済みです。</Notice>
      ) : (
        <>
          <PostForm
            postId={post.id}
            initialValues={toPostFormValues(post)}
            submitLabel="保存する"
            onDirtyChange={setDirty}
            onError={(error) => setConflict(hasProblemCode(error, "VERSION_CONFLICT"))}
            onSubmit={async (body) => {
              setFailure(undefined);
              const result = await edit.mutateAsync({ params, body });
              rememberPosition(result.position);
              setVersion(result.version);
            }}
          />
          <div className={styles.lifecycle}>
            {status === "PUBLISHED" ? (
              <Button
                variant="secondary"
                disabled={busy || dirty}
                onClick={() => changeStatus(unpublish, "UNPUBLISHED")}
              >
                非公開にする
              </Button>
            ) : (
              <Button disabled={busy || dirty} onClick={() => changeStatus(publish, "PUBLISHED")}>
                公開する
              </Button>
            )}
            <Button variant="danger" disabled={busy} onClick={deletePost}>
              削除する
            </Button>
            {dirty && <span className={styles.hint}>公開と非公開は、保存してから行えます</span>}
          </div>
        </>
      )}
    </>
  );
}
