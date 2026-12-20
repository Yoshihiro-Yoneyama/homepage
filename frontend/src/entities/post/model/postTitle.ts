export function postTitleOf(loaderData: unknown): string | undefined {
  if (typeof loaderData !== "object" || loaderData === null || !("title" in loaderData)) {
    return undefined;
  }
  return typeof loaderData.title === "string" ? loaderData.title : undefined;
}
