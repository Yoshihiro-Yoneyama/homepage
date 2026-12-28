import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";
import { forgetCsrfToken } from "./src/shared/api";
import { apiServer } from "./src/shared/testing";

beforeAll(() => apiServer.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  cleanup();
  apiServer.resetHandlers();
  forgetCsrfToken();
  localStorage.clear();
});
afterAll(() => apiServer.close());
