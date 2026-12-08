import createFetchClient from "openapi-fetch";
import createQueryClient from "openapi-react-query";
import { csrfMiddleware } from "./csrf";
import type { paths } from "./schema";

export const apiClient = createFetchClient<paths>({
  baseUrl: globalThis.location?.origin ?? "",
  fetch: (request) => globalThis.fetch(request),
});

apiClient.use(csrfMiddleware);

export const $api = createQueryClient(apiClient);
