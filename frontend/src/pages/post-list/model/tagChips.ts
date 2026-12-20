export type TagChip = {
  readonly label: string;
  readonly tag: string | undefined;
  readonly current: boolean;
};

export function tagChipsOf(
  posts: readonly { readonly tags: readonly string[] }[],
  activeTag: string | undefined,
): readonly TagChip[] {
  const loaded = [...new Set(posts.flatMap((post) => post.tags))];
  const tags = activeTag === undefined || loaded.includes(activeTag) ? loaded : [...loaded, activeTag];
  return [
    { label: "すべて", tag: undefined, current: activeTag === undefined },
    ...tags.map((tag) => ({ label: `#${tag}`, tag, current: tag === activeTag })),
  ];
}
