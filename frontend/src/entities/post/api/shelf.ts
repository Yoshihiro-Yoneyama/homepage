import { $api, type components } from "@/shared/api";

export type Shelf = components["schemas"]["ShelfResponse"];
export type Book = components["schemas"]["BookResponse"];

export type ShelfChoice = { readonly number: number | undefined; readonly tag: string | undefined };

export function useShelf({ number, tag }: ShelfChoice) {
  const query = { ...(number === undefined ? {} : { number }), ...(tag === undefined ? {} : { tag }) };
  return $api.useQuery(
    "get",
    "/api/shelf",
    { params: { query } },
    {
      placeholderData: (previous, previousQuery) =>
        previousQuery?.queryKey[2]?.params?.query?.tag === tag ? previous : undefined,
    },
  );
}
