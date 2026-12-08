import type { Middleware } from "openapi-fetch";
import type { components } from "./schema";

type CsrfToken = components["schemas"]["CsrfTokenResponse"];

const SAFE_METHODS: ReadonlySet<string> = new Set(["GET", "HEAD", "OPTIONS"]);

let current: CsrfToken | undefined;

export function rememberCsrfToken(token: CsrfToken): void {
  current = token;
}

export function forgetCsrfToken(): void {
  current = undefined;
}

export const csrfMiddleware: Middleware = {
  onRequest({ request }) {
    if (current !== undefined && !SAFE_METHODS.has(request.method)) {
      request.headers.set(current.headerName, current.token);
    }
    return request;
  },
};
