import { randomInt } from "node:crypto";
import { type APIRequestContext, expect, test } from "@playwright/test";

const BODY_LIMIT = 11 * 1024 * 1024;
const API_BODY_LIMIT = 1024 * 1024;

test("Traefik は 11MiB を超える本文を backend に渡さず 413 で断る", async ({ request }) => {
  const response = await request.post("/api/admin/images", {
    multipart: { file: { name: "too-large.png", mimeType: "image/png", buffer: Buffer.alloc(BODY_LIMIT) } },
  });
  expect(response.status()).toBe(413);
  expect(response.headers()["content-type"] ?? "").not.toContain("json");
});

test("Traefik は画像のアップロード以外の API に 1MiB を超える本文を渡さず 413 で断る", async ({ request }) => {
  const response = await request.post("/api/posts", {
    headers: { "Content-Type": "application/json" },
    data: Buffer.alloc(API_BODY_LIMIT + 1, "a"),
  });
  expect(response.status()).toBe(413);
  expect(response.headers()["content-type"] ?? "").not.toContain("json");
});

async function failLoginFrom(request: APIRequestContext, forwardedFor: string) {
  const response = await request.post("/api/login", {
    headers: { "X-Forwarded-For": forwardedFor },
    data: { loginId: "nobody", password: "wrong" },
  });
  return response.status();
}

test("ログインの回数は X-Forwarded-For を右から読んだ元の IP アドレスで数え、左に足した偽の IP アドレスでは逃れられない", async ({
  request,
}) => {
  const lastOctet = randomInt(1, 255);
  const client = `203.0.113.${lastOctet}`;
  const otherClient = `203.0.113.${(lastOctet % 254) + 1}`;
  const statuses: number[] = [];
  for (let attempt = 1; attempt <= 6; attempt++) {
    statuses.push(await failLoginFrom(request, `198.51.100.${attempt}, ${client}`));
  }
  expect(statuses).toEqual([401, 401, 401, 401, 401, 429]);
  expect(await failLoginFrom(request, otherClient)).toBe(401);
});
