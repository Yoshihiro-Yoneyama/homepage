export type TagChip = {
  readonly label: string;
  readonly tag: string | undefined;
  readonly current: boolean;
};

export function tagChipsOf(tags: readonly string[], activeTag: string | undefined): readonly TagChip[] {
  const shown = activeTag === undefined || tags.includes(activeTag) ? tags : [...tags, activeTag];
  return [
    { label: "すべて", tag: undefined, current: activeTag === undefined },
    ...shown.map((tag) => ({ label: `#${tag}`, tag, current: tag === activeTag })),
  ];
}
