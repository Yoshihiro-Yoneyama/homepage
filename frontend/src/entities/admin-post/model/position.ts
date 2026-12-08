let latest = 0;

export function rememberPosition(position: number): void {
  latest = Math.max(latest, position);
}

export function knownPosition(): number {
  return latest;
}
