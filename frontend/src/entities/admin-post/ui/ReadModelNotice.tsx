import { Button, Notice } from "@/shared/ui";
import { type ReadModelStatus, usePostReadModel } from "../api/adminPosts";
import { knownPosition } from "../model/position";

export function ReadModelNotice({
  status,
  onReload,
}: {
  readonly status: ReadModelStatus;
  readonly onReload: () => void;
}) {
  const readModel = usePostReadModel(knownPosition(), status === "LAGGING");
  const current = readModel.data?.status ?? status;
  if (status === "CAUGHT_UP") {
    return null;
  }
  if (current === "HALTED") {
    return <Notice tone="error">記事の一覧への反映が止まっています。サーバーのログを確かめてください。</Notice>;
  }
  if (current === "CAUGHT_UP") {
    return (
      <Notice tone="info">
        保存した内容を反映しました。{" "}
        <Button variant="secondary" onClick={onReload}>
          最新の内容を読み込む
        </Button>
      </Notice>
    );
  }
  return <Notice tone="info">保存した内容を反映しています。表示は少し前の内容です。</Notice>;
}
