import { valibotResolver } from "@hookform/resolvers/valibot";
import { type ChangeEvent, useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { commandErrorMessage } from "@/shared/api";
import { Button, Markdown, Notice, TextAreaField, TextField } from "@/shared/ui";
import { IMAGE_TYPES, ImageUploadError, uploadImage } from "../api/uploadImage";
import { fieldErrorsOf, type PostFormValues, type PostRequest, postFormSchema, toPostRequest } from "../model/postForm";
import * as styles from "./PostForm.css";

type Props = {
  readonly initialValues: PostFormValues;
  readonly submitLabel: string;
  readonly onSubmit: (request: PostRequest) => Promise<unknown>;
  readonly onError?: (error: unknown) => void;
  readonly onDirtyChange?: (dirty: boolean) => void;
};

export function PostForm({ initialValues, submitLabel, onSubmit, onError, onDirtyChange }: Props) {
  const form = useForm<PostFormValues>({ resolver: valibotResolver(postFormSchema), defaultValues: initialValues });
  const [mode, setMode] = useState<"write" | "preview">("write");
  const [failure, setFailure] = useState<string | undefined>();
  const { errors, isDirty, isSubmitting } = form.formState;
  const bodyField = form.register("body");
  const bodyElement = useRef<HTMLTextAreaElement | null>(null);
  const fileInput = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadFailure, setUploadFailure] = useState<string | undefined>();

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
      {failure !== undefined && <Notice tone="error">{failure}</Notice>}
      <TextField label="タイトル" error={errors.title?.message} {...form.register("title")} />
      <TextField
        label="slug"
        hint="記事の URL（/posts/slug）になります。公開したあとは変えられません。"
        error={errors.slug?.message}
        spellCheck={false}
        {...form.register("slug")}
      />
      <TextField
        label="タグ"
        hint="空白かカンマで区切って、5 個まで"
        error={errors.tags?.message}
        spellCheck={false}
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
          error={errors.body?.message}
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
      <div className={styles.actions}>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "保存しています" : submitLabel}
        </Button>
        {isDirty && <span className={styles.unsaved}>保存していない変更があります</span>}
      </div>
    </form>
  );
}
