export type TagChip = {
  readonly label: string;
  readonly tag: string | undefined;
  readonly current: boolean;
};

export function tagChipsOf(tags: readonly string[], activeTag: string | undefined): readonly TagChip[] {
  const isActive = (tag: string) => tag.toLowerCase() === activeTag?.toLowerCase();
  const shown = activeTag === undefined || tags.some(isActive) ? tags : [...tags, activeTag];
  return [
    { label: "すべて", tag: undefined, current: activeTag === undefined },
    ...shown.map((tag) => ({ label: `#${tag}`, tag, current: isActive(tag) })),
  ];
}
