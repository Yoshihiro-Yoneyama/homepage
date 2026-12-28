import type { UnsavedPost } from "@/entities/admin-post";
import { codePointLength, formatDateTime } from "@/shared/lib";
import { Button, Notice } from "@/shared/ui";
import * as styles from "./PostForm.css";

type Props = {
  readonly unsaved: UnsavedPost;
  readonly overtaken: boolean;
  readonly disabled: boolean;
  readonly onContinue: () => void;
  readonly onDiscard: () => void;
};

export function UnsavedPostNotice({ unsaved, overtaken, disabled, onContinue, onDiscard }: Props) {
  const { title, body } = unsaved.values;
  return (
    <Notice tone="info">
      <p className={styles.unsavedText}>
        {title.trim() === "" ? "タイトルのない記事" : `「${title}」`}の書きかけが、このブラウザに残っています（
        {formatDateTime(unsaved.keptAt)}、本文 {codePointLength(body)} 文字）。
      </p>
      {overtaken && (
        <p className={styles.unsavedText}>
          書きかけのあとに、記事の内容が変わっています。続きから書いて保存すると、今の内容は書きかけの内容に置き換わります。
        </p>
      )}
      <div className={styles.unsavedActions}>
        <Button disabled={disabled} onClick={onContinue}>
          続きから書く
        </Button>
        <Button variant="secondary" disabled={disabled} onClick={onDiscard}>
          捨てる
        </Button>
      </div>
    </Notice>
  );
}
