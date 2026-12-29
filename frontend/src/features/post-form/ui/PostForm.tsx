import { valibotResolver } from "@hookform/resolvers/valibot";
import { type ChangeEvent, useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import {
  forgetUnsavedPost,
  keepUnsavedPost,
  newUnsavedPostKey,
  type UnsavedPost,
  unsavedPostsOf,
} from "@/entities/admin-post";
import { commandErrorMessage } from "@/shared/api";
import { codePointLength } from "@/shared/lib";
import { Button, Markdown, Notice, TextAreaField, TextField } from "@/shared/ui";
import { IMAGE_TYPES, ImageUploadError, uploadImage } from "../api/uploadImage";
import {
  BODY_MAX_LENGTH,
  EMPTY_POST,
  fieldErrorsOf,
  isSamePost,
  type PostFormValues,
  type PostRequest,
  postFormSchema,
  toPostRequest,
} from "../model/postForm";
import * as styles from "./PostForm.css";
import { UnsavedPostNotice } from "./UnsavedPostNotice";

type Props = {
  readonly postId: string | null;
  readonly initialValues: PostFormValues;
  readonly submitLabel: string;
  readonly onSubmit: (request: PostRequest) => Promise<unknown>;
  readonly onError?: (error: unknown) => void;
  readonly onDirtyChange?: (dirty: boolean) => void;
};

function unsavedPostsExcept(ownKey: string | undefined, postId: string | null): readonly UnsavedPost[] {
  return unsavedPostsOf(postId).filter(({ key }) => key !== ownKey);
}

export function PostForm({ postId, initialValues, submitLabel, onSubmit, onError, onDirtyChange }: Props) {
  const form = useForm<PostFormValues>({ resolver: valibotResolver(postFormSchema), defaultValues: initialValues });
  const [mode, setMode] = useState<"write" | "preview">("write");
  const [failure, setFailure] = useState<string | undefined>();
  const { errors, isDirty, isSubmitting } = form.formState;
  const saved = { ...EMPTY_POST, ...form.formState.defaultValues };
  const bodyField = form.register("body");
  const bodyValue = useWatch({ control: form.control, name: "body" });
  const bodyElement = useRef<HTMLTextAreaElement | null>(null);
  const fileInput = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadFailure, setUploadFailure] = useState<string | undefined>();
  const ownKey = useRef<string | undefined>(undefined);
  const [kept, setKept] = useState(true);
  const [unsavedPosts, setUnsavedPosts] = useState(() => unsavedPostsOf(postId));
  const offers = unsavedPosts.filter((unsaved) => !isSamePost(unsaved.values, saved));

  useEffect(
    () =>
      form.subscribe({
        formState: { values: true },
        callback: ({ values, defaultValues }) => {
          const basedOn = { ...EMPTY_POST, ...defaultValues };
          if (!isSamePost(values, basedOn)) {
            ownKey.current ??= newUnsavedPostKey();
            setKept(keepUnsavedPost(ownKey.current, { postId, values, basedOn }));
          } else if (ownKey.current !== undefined) {
            forgetUnsavedPost(ownKey.current);
          }
        },
      }),
    [form.subscribe, postId],
  );

  useEffect(() => {
    const readAgain = () => setUnsavedPosts(unsavedPostsExcept(ownKey.current, postId));
    window.addEventListener("storage", readAgain);
    return () => window.removeEventListener("storage", readAgain);
  }, [postId]);

  const continueFrom = (unsaved: UnsavedPost) => {
    ownKey.current = undefined;
    forgetUnsavedPost(unsaved.key);
    form.reset(unsaved.values, { keepDefaultValues: true });
    setMode("write");
    setUnsavedPosts(unsavedPostsExcept(ownKey.current, postId));
  };
  const discard = (unsaved: UnsavedPost) => {
    if (!window.confirm("書きかけを捨てます。捨てた書きかけは元に戻せません。")) {
      return;
    }
    forgetUnsavedPost(unsaved.key);
    setUnsavedPosts(unsavedPostsExcept(ownKey.current, postId));
  };

  const insertImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file === undefined) {
      return;
    }
    setUploading(true);
    setUploadFailure(undefined);
    try {
      const image = await uploadImage(file);
      const body = form.getValues("body");
      const cursor = bodyElement.current?.selectionStart ?? body.length;
      const markdown = `![画像の説明](${image.url})`;
      form.setValue("body", `${body.slice(0, cursor)}${markdown}${body.slice(cursor)}`, { shouldDirty: true });
    } catch (error) {
      setUploadFailure(error instanceof ImageUploadError ? error.message : "画像を保存できませんでした。");
    } finally {
      setUploading(false);
    }
  };

  useEffect(() => onDirtyChange?.(isDirty), [isDirty, onDirtyChange]);

  const submit = form.handleSubmit(
    async (values) => {
      setFailure(undefined);
      try {
        await onSubmit(toPostRequest(values));
        if (ownKey.current !== undefined) {
          forgetUnsavedPost(ownKey.current);
        }
        form.reset(values);
      } catch (error) {
        for (const { field, message } of fieldErrorsOf(error)) {
          form.setError(field, { message });
        }
        setFailure(commandErrorMessage(error));
        onError?.(error);
      }
    },
    () => setMode("write"),
  );

  return (
    <form noValidate onSubmit={submit}>
      {offers.map((unsaved) => (
        <UnsavedPostNotice
          key={unsaved.key}
          unsaved={unsaved}
          overtaken={!isSamePost(unsaved.basedOn, saved)}
          disabled={isSubmitting}
          onContinue={() => continueFrom(unsaved)}
          onDiscard={() => discard(unsaved)}
        />
      ))}
      {failure !== undefined && <Notice tone="error">{failure}</Notice>}
      <TextField label="タイトル" error={errors.title?.message} readOnly={isSubmitting} {...form.register("title")} />
      <TextField
        label="slug"
        hint="記事の URL（/posts/slug）になります。公開したあとは変えられません。"
        error={errors.slug?.message}
        spellCheck={false}
        readOnly={isSubmitting}
        {...form.register("slug")}
      />
      <TextField
        label="タグ"
        hint="空白かカンマで区切って、5 個まで"
        error={errors.tags?.message}
        spellCheck={false}
        readOnly={isSubmitting}
        {...form.register("tags")}
      />
      <div className={styles.tabs}>
        <Button
          variant={mode === "write" ? "primary" : "secondary"}
          aria-pressed={mode === "write"}
          onClick={() => setMode("write")}
        >
          書く
        </Button>
        <Button
          variant={mode === "preview" ? "primary" : "secondary"}
          aria-pressed={mode === "preview"}
          onClick={() => setMode("preview")}
        >
          プレビュー
        </Button>
        <Button variant="secondary" disabled={uploading} onClick={() => fileInput.current?.click()}>
          {uploading ? "画像を保存しています" : "画像を貼る"}
        </Button>
        <input
          ref={fileInput}
          className={styles.fileInput}
          type="file"
          accept={IMAGE_TYPES.join(",")}
          aria-label="貼る画像"
          onChange={insertImage}
        />
      </div>
      {uploadFailure !== undefined && <Notice tone="error">{uploadFailure}</Notice>}
      {mode === "write" ? (
        <TextAreaField
          label="本文（Markdown）"
          rows={24}
          hint={`${codePointLength(bodyValue).toLocaleString("ja-JP")} / ${BODY_MAX_LENGTH.toLocaleString("ja-JP")} 文字`}
          error={errors.body?.message}
          readOnly={isSubmitting}
          {...bodyField}
          ref={(element) => {
            bodyField.ref(element);
            bodyElement.current = element;
          }}
        />
      ) : (
        <section className={styles.preview} aria-label="本文のプレビュー">
          <Markdown source={form.getValues("body")} />
        </section>
      )}
      {isDirty && !kept && (
        <Notice tone="error">書きかけをこのブラウザに残せませんでした。画面を閉じる前に保存してください。</Notice>
      )}
      <div className={styles.actions}>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "保存しています" : submitLabel}
        </Button>
        {isDirty && <span className={styles.unsaved}>保存していない変更があります</span>}
        {isDirty && kept && <span className={styles.unsaved}>書きかけは、このブラウザに残しています</span>}
      </div>
    </form>
  );
}
