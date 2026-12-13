import { type DefaultOptions, QueryClient } from "@tanstack/react-query";
import { retryDelay, shouldRetry } from "./retry";

export const queryDefaults = {
  staleTime: 30_000,
  retry: shouldRetry,
  retryDelay,
} satisfies DefaultOptions["queries"];

export const queryClient = new QueryClient({ defaultOptions: { queries: queryDefaults } });
