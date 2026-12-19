import { expect, test } from "@playwright/test";

const BODY_LIMIT = 11 * 1024 * 1024;

test("Traefik は 11MiB を超える本文を backend に渡さず 413 で断る", async ({ request }) => {
  const response = await request.post("/api/admin/images", {
    multipart: { file: { name: "too-large.png", mimeType: "image/png", buffer: Buffer.alloc(BODY_LIMIT) } },
  });
  expect(response.status()).toBe(413);
  expect(response.headers()["content-type"] ?? "").not.toContain("json");
});
