export type HeadingPosition = { readonly id: string; readonly top: number };

export const readingLine = 120;

export function currentHeadingOf(positions: readonly HeadingPosition[], atPageEnd: boolean): string | undefined {
  const reached = atPageEnd ? positions.at(-1) : positions.findLast(({ top }) => top <= readingLine);
  return (reached ?? positions[0])?.id;
}
