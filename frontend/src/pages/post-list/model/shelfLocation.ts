const shelfNumber = /^[1-9]\d{0,8}$/;

export function shelfNumberOf(param: string | null): number | undefined {
  return param !== null && shelfNumber.test(param) ? Number(param) : undefined;
}

type ShelfLocation = {
  readonly tag: string | undefined;
  readonly number: number;
  readonly count: number;
};

export function shelfSearchOf({ tag, number, count }: ShelfLocation): string {
  const params = new URLSearchParams({
    ...(tag === undefined ? {} : { tag }),
    ...(number === count ? {} : { shelf: String(number) }),
  });
  return params.size === 0 ? "" : `?${params}`;
}
