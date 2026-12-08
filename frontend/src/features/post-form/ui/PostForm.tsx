import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { commandErrorMessage } from "@/shared/api";
import { Button, Markdown, Notice, TextAreaField, TextField } from "@/shared/ui";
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
  const form = useForm<PostFormValues>({ resolver: zodResolver(postFormSchema), defaultValues: initialValues });
  const [mode, setMode] = useState<"write" | "preview">("write");
  const [failure, setFailure] = useState<string | undefined>();
  const { errors, isDirty, isSubmitting } = form.formState;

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
      </div>
      {mode === "write" ? (
        <TextAreaField label="本文（Markdown）" rows={24} error={errors.body?.message} {...form.register("body")} />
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
