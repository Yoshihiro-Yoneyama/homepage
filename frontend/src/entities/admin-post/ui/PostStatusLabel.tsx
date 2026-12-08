import type { PostStatus } from "../api/adminPosts";
import * as styles from "./PostStatusLabel.css";

const LABELS: Readonly<Record<PostStatus, string>> = {
  DRAFT: "下書き",
  PUBLISHED: "公開中",
  UNPUBLISHED: "非公開",
  DELETED: "削除済み",
};

export function PostStatusLabel({ status }: { readonly status: PostStatus }) {
  return <span className={styles.label[status]}>{LABELS[status]}</span>;
}
