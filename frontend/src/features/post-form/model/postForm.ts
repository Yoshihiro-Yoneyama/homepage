import * as v from "valibot";
import { type components, problemOf } from "@/shared/api";
import { codePointLength } from "@/shared/lib";

export type PostRequest = components["schemas"]["DraftPostRequest"];

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const BODY_MAX_LENGTH = 100_000;

export function splitTags(value: string): string[] {
  return value.split(/[\s,、]+/u).filter((tag) => tag !== "");
}

export const postFormSchema = v.object({
  title: v.pipe(
    v.string(),
    v.check((value) => value.trim() !== "", "タイトルを入力してください"),
    v.check((value) => codePointLength(value) <= 100, "タイトルは 100 文字までにします"),
  ),
  slug: v.pipe(
    v.string(),
    v.check(
      (value) => value.length >= 3 && value.length <= 50 && SLUG.test(value),
      "英小文字と数字をハイフンでつないだ 3〜50 文字にします",
    ),
  ),
  tags: v.pipe(
    v.string(),
    v.check((value) => splitTags(value).length <= 5, "タグは 5 個までにします"),
    v.check((value) => splitTags(value).every((tag) => codePointLength(tag) <= 30), "タグは 1 つ 30 文字までにします"),
    v.check(
      (value) => new Set(splitTags(value).map((tag) => tag.toLowerCase())).size === splitTags(value).length,
      "同じタグが重なっています",
    ),
  ),
  body: v.pipe(
    v.string(),
    v.check((value) => value.trim() !== "", "本文を入力してください"),
    v.check(
      (value) => codePointLength(value) <= BODY_MAX_LENGTH,
      `本文は ${BODY_MAX_LENGTH.toLocaleString("ja-JP")} 文字までにします`,
    ),
  ),
});

export type PostFormValues = v.InferOutput<typeof postFormSchema>;

export const EMPTY_POST: PostFormValues = { title: "", slug: "", tags: "", body: "" };

export function toPostRequest(values: PostFormValues): PostRequest {
  return { title: values.title, slug: values.slug, tags: splitTags(values.tags), body: values.body };
}

export function toPostFormValues(post: PostRequest): PostFormValues {
  return { title: post.title, slug: post.slug, tags: post.tags.join(" "), body: post.body };
}

export function isSamePost(a: PostFormValues, b: PostFormValues): boolean {
  return a.title === b.title && a.slug === b.slug && a.body === b.body && tagsKeyOf(a) === tagsKeyOf(b);
}

function tagsKeyOf(values: PostFormValues): string {
  return splitTags(values.tags).join(" ").toLowerCase();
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
