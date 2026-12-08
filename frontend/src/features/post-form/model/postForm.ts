import { z } from "zod";
import { type components, problemOf } from "@/shared/api";
import { codePointLength } from "@/shared/lib";

export type PostRequest = components["schemas"]["DraftPostRequest"];

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export function splitTags(value: string): string[] {
  return value.split(/[\s,、]+/u).filter((tag) => tag !== "");
}

export const postFormSchema = z.object({
  title: z
    .string()
    .refine((value) => value.trim() !== "", "タイトルを入力してください")
    .refine((value) => codePointLength(value) <= 100, "タイトルは 100 文字までにします"),
  slug: z
    .string()
    .refine(
      (value) => value.length >= 3 && value.length <= 50 && SLUG.test(value),
      "英小文字と数字をハイフンでつないだ 3〜50 文字にします",
    ),
  tags: z
    .string()
    .refine((value) => splitTags(value).length <= 5, "タグは 5 個までにします")
    .refine((value) => splitTags(value).every((tag) => codePointLength(tag) <= 30), "タグは 1 つ 30 文字までにします")
    .refine((value) => new Set(splitTags(value)).size === splitTags(value).length, "同じタグが重なっています"),
  body: z
    .string()
    .refine((value) => value.trim() !== "", "本文を入力してください")
    .refine((value) => codePointLength(value) <= 100_000, "本文は 100,000 文字までにします"),
});

export type PostFormValues = z.infer<typeof postFormSchema>;

export const EMPTY_POST: PostFormValues = { title: "", slug: "", tags: "", body: "" };

export function toPostRequest(values: PostFormValues): PostRequest {
  return { title: values.title, slug: values.slug, tags: splitTags(values.tags), body: values.body };
}

export function toPostFormValues(post: PostRequest): PostFormValues {
  return { title: post.title, slug: post.slug, tags: post.tags.join(" "), body: post.body };
}

const FIELDS: ReadonlySet<string> = new Set(["title", "slug", "tags", "body"]);

export type FieldError = { readonly field: keyof PostFormValues; readonly message: string };

export function fieldErrorsOf(error: unknown): FieldError[] {
  const problem = problemOf(error);
  switch (problem?.code) {
    case "POST_SLUG_DUPLICATED":
      return [{ field: "slug", message: "この slug は、ほかの記事で使っています" }];
    case "POST_SLUG_LOCKED":
      return [{ field: "slug", message: "公開したことのある記事の slug は変えられません" }];
    case "VALIDATION_FAILED":
      return (problem.errors ?? []).flatMap((invalid) =>
        FIELDS.has(invalid.field)
          ? [{ field: invalid.field as keyof PostFormValues, message: "この項目を確かめてください" }]
          : [],
      );
    default:
      return [];
  }
}
