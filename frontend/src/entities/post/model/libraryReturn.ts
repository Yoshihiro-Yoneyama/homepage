type LibraryReturn = { readonly librarySearch: string };

export function rememberLibrary(search: string): LibraryReturn {
  return { librarySearch: search };
}

export function librarySearchOf(state: unknown): string {
  return typeof state === "object" &&
    state !== null &&
    "librarySearch" in state &&
    typeof state.librarySearch === "string"
    ? state.librarySearch
    : "";
}
