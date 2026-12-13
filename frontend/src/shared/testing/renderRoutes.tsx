import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { queryDefaults } from "@/shared/api";

type StubRoutes = Parameters<typeof createRoutesStub>[0];

export function renderRoutes(routes: StubRoutes, url: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { ...queryDefaults, retryDelay: 0 } } });
  const Stub = createRoutesStub(routes);
  return render(
    <QueryClientProvider client={queryClient}>
      <Stub initialEntries={[url]} />
    </QueryClientProvider>,
  );
}
