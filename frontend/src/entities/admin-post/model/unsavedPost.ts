import * as v from "valibot";

const KEY_PREFIX = "unsaved-post:";

const valuesSchema = v.object({ title: v.string(), slug: v.string(), tags: v.string(), body: v.string() });

const contentSchema = v.object({
  postId: v.nullable(v.string()),
  values: valuesSchema,
  basedOn: valuesSchema,
  keptAt: v.string(),
});

const storedSchema = v.pipe(v.string(), v.parseJson(), contentSchema);

type UnsavedContent = Readonly<v.InferOutput<typeof contentSchema>>;

export type UnsavedPost = UnsavedContent & { readonly key: string };

export function newUnsavedPostKey(): string {
  return `${KEY_PREFIX}${crypto.randomUUID()}`;
}

export function keepUnsavedPost(key: string, content: Omit<UnsavedContent, "keptAt">): boolean {
  try {
    localStorage.setItem(key, JSON.stringify({ ...content, keptAt: new Date().toISOString() }));
    return true;
  } catch {
    return false;
  }
}

export function unsavedPostsOf(postId: string | null): readonly UnsavedPost[] {
  return unsavedPostKeys()
    .flatMap((key) => {
      const stored = v.safeParse(storedSchema, localStorage.getItem(key));
      return stored.success ? [{ key, ...stored.output }] : [];
    })
    .filter((unsaved) => unsaved.postId === postId)
    .toSorted((a, b) => b.keptAt.localeCompare(a.keptAt));
}

export function hasUnsavedPosts(): boolean {
  return unsavedPostKeys().length > 0;
}

export function forgetUnsavedPost(key: string): void {
  localStorage.removeItem(key);
}

export function forgetUnsavedPostsOf(postId: string): void {
  for (const { key } of unsavedPostsOf(postId)) {
    forgetUnsavedPost(key);
  }
}

export function forgetAllUnsavedPosts(): void {
  for (const key of unsavedPostKeys()) {
    forgetUnsavedPost(key);
  }
}

function unsavedPostKeys(): readonly string[] {
  return Object.keys(localStorage).filter((key) => key.startsWith(KEY_PREFIX));
}
