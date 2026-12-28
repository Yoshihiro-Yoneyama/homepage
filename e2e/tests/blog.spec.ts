import { randomBytes } from "node:crypto";
import { crc32, deflateSync } from "node:zlib";
import { expect, type Page, test } from "@playwright/test";

const RED_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAQAAAADCAIAAAA7ljmRAAAAEElEQVR4nGP4z8AARww4OQD1MQv1NXv7ggAAAABJRU5ErkJggg==",
  "base64",
);

function pngChunk(type: string, data: Buffer) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typeAndData = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(typeAndData));
  return Buffer.concat([length, typeAndData, checksum]);
}

function noisePng(side: number) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(side, 0);
  header.writeUInt32BE(side, 4);
  header.set([8, 2, 0, 0, 0], 8);
  const rows = Array.from({ length: side }, () => Buffer.concat([Buffer.of(0), randomBytes(side * 3)]));
  return Buffer.concat([
    Buffer.from("89504e470d0a1a0a", "hex"),
    pngChunk("IHDR", header),
    pngChunk("IDAT", deflateSync(Buffer.concat(rows), { level: 0 })),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

const MIB = 1024 * 1024;

const loginId = process.env["ADMIN_LOGIN_ID"] ?? "";
const password = process.env["E2E_ADMIN_PASSWORD"] ?? "";

async function expectNoHorizontalScroll(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth, page.url()).toBeLessThanOrEqual(clientWidth);
}

async function expectSiteNavOnOneLine(page: Page) {
  const tops = await page
    .getByRole("navigation", { name: "サイト", exact: true })
    .getByRole("link")
    .evaluateAll((links) => links.map((link) => link.getBoundingClientRect().top));
  expect(new Set(tops).size, page.url()).toBe(1);
}

async function reloadUntil(page: Page, check: () => Promise<void>) {
  await expect(async () => {
    await page.reload();
    await check();
  }).toPass({ timeout: 30_000, intervals: [500, 1000, 2000] });
}

test("書いた記事を公開すると読者に見え、非公開にすると見えなくなる", async ({ page }) => {
  test.skip(loginId === "" || password === "", "scripts/run.sh から実行してください");
  const cspViolations: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" && message.text().includes("Content Security Policy")) {
      cspViolations.push(message.text());
    }
  });
  const id = Date.now().toString(36);
  const title = `E2E で書いた記事 ${id}`;
  const slug = `e2e-${id}`;

  await test.step("管理画面はログインを求める", async () => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login\?next=%2Fadmin$/);
    await page.getByLabel("ログイン ID").fill(loginId);
    await page.getByLabel("パスワード").fill(password);
    await page.getByRole("button", { name: "ログインする" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "記事" })).toBeVisible();
  });

  await test.step("下書きを保存して公開する（画像を貼る）", async () => {
    await page.getByRole("link", { name: "新しい記事を書く" }).click();
    await page.getByLabel("タイトル").fill(title);
    await page.getByLabel("slug").fill(slug);
    await page.getByLabel("タグ").fill("e2e playwright");
    await page
      .getByLabel("本文（Markdown）")
      .fill(
        "E2E の本文です。\n\n## 見出し\n\n```java\npublic record Post(String title) {}\n```\n\n| 段階 | 中身 | 状態 |\n|---|---|---|\n| 6a | Traefik と backend 2 台 | 終わり |\n\n",
      );
    await page.getByLabel("貼る画像").setInputFiles({ name: "red.png", mimeType: "image/png", buffer: RED_PNG });
    await expect(page.getByLabel("本文（Markdown）")).toHaveValue(/!\[画像の説明\]\(\/images\/[0-9a-f]{64}\.png\)/);
    await page.getByRole("button", { name: "下書きとして保存する" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "記事を編集" })).toBeVisible();
    await expect(page.getByText("下書き", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "公開する" }).click();
    await expect(page.getByText("公開中", { exact: true })).toBeVisible();
  });

  await test.step("1 MiB を超える画像も貼れて、配られる", async () => {
    const large = noisePng(840);
    expect(large.length).toBeGreaterThan(2 * MIB);
    await page.goto("/admin/posts/new");
    const upload = page.waitForResponse((response) => response.url().endsWith("/api/admin/images"));
    await page.getByLabel("貼る画像").setInputFiles({ name: "large.png", mimeType: "image/png", buffer: large });
    expect((await upload).status()).toBe(201);
    const body = page.getByLabel("本文（Markdown）");
    await expect(body).toHaveValue(/\/images\/[0-9a-f]{64}\.png/);
    const src = /\/images\/[0-9a-f]{64}\.png/.exec(await body.inputValue())?.[0] ?? "";
    const imageResponse = await page.request.get(src);
    expect(imageResponse.status()).toBe(200);
    expect(imageResponse.headers()["content-type"]).toBe("image/png");
    expect((await imageResponse.body()).length).toBeGreaterThan(MIB);
  });

  await test.step("保存せずに離れても、次に開いたときに続きから書ける", async () => {
    await page.goto("/admin/posts/new");
    await page.getByRole("button", { name: "続きから書く" }).click();
    await expect(page.getByLabel("本文（Markdown）")).toHaveValue(/\/images\/[0-9a-f]{64}\.png/);
  });

  await test.step("読者の一覧と記事に表示される", async () => {
    await page.goto("/posts");
    const listed = page.getByRole("list", { name: "この棚の本" }).getByRole("link", { name: title });
    await reloadUntil(page, () => expect(listed).toBeVisible({ timeout: 1000 }));
    await expect(page.getByRole("region", { name: "本棚" }).getByRole("link", { name: title })).toBeVisible();
    await listed.click();
    await expect(page).toHaveURL(`/posts/${slug}`);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "見出し" })).toBeVisible();
    await expect(page.locator("pre.shiki")).toContainText("public record Post");
    const image = page.getByRole("img", { name: "画像の説明" });
    await expect(image).toHaveJSProperty("naturalWidth", 4);
    const imageResponse = await page.request.get((await image.getAttribute("src")) ?? "");
    expect(imageResponse.headers()["content-type"]).toBe("image/png");
    expect(imageResponse.headers()["x-content-type-options"]).toBe("nosniff");
    expect(imageResponse.headers()["cache-control"]).toContain("immutable");
    await expect(page).toHaveTitle(`${title} | Yoshihiro Yoneyama`);
  });

  await test.step("タグで絞り込める", async () => {
    await page.getByRole("link", { name: "#playwright" }).click();
    const filter = page.getByRole("navigation", { name: "タグで絞り込む" });
    await expect(filter.getByRole("link", { name: "#playwright" })).toHaveAttribute("aria-current", "page");
    await expect(
      page.getByRole("list", { name: "この棚の本" }).getByRole("link", { name: title }),
    ).toBeVisible();
  });

  await test.step("スマホの幅でも横にはみ出さず、ナビは 1 行に収まり、入力欄を触っても拡大されない", async () => {
    const viewport = page.viewportSize();
    await page.setViewportSize({ width: 375, height: 812 });
    for (const path of ["/", "/posts", `/posts/${slug}`, "/profile", "/work", "/contact", "/legal", "/privacy"]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      await expectNoHorizontalScroll(page);
      await expectSiteNavOnOneLine(page);
    }
    await page.goto("/admin");
    await page.waitForLoadState("networkidle");
    await expectNoHorizontalScroll(page);
    await page.goto("/admin/posts/new");
    await expectNoHorizontalScroll(page);
    const fontSizes = await page
      .locator("input:not([type=file]):not([type=hidden]), textarea")
      .evaluateAll((fields) => fields.map((field) => Number.parseFloat(getComputedStyle(field).fontSize)));
    expect(Math.min(...fontSizes)).toBeGreaterThanOrEqual(16);
    if (viewport !== null) {
      await page.setViewportSize(viewport);
    }
  });

  await test.step("非公開にすると、読者には見つからない", async () => {
    await page.goto("/admin");
    await reloadUntil(page, () => expect(page.getByRole("link", { name: title })).toBeVisible({ timeout: 1000 }));
    await page.getByRole("link", { name: title }).click();
    await page.getByRole("button", { name: "非公開にする" }).click();
    await expect(page.getByText("非公開", { exact: true })).toBeVisible();
    await page.goto(`/posts/${slug}`);
    await reloadUntil(page, () =>
      expect(page.getByRole("heading", { level: 1, name: "ページが見つかりません" })).toBeVisible({ timeout: 1000 }),
    );
  });

  await test.step("画面にはセキュリティのヘッダーが付き、CSP に止められた読み込みはない", async () => {
    const response = await page.request.get("/");
    const headers = response.headers();
    expect(headers["content-security-policy"]).toContain("script-src 'self' 'sha256-");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["cache-control"]).toBe("no-cache");
    expect(cspViolations).toEqual([]);
  });

  await test.step("ない画像と JS の 404 は、1 年間キャッシュさせない", async () => {
    for (const path of [`/images/${"0".repeat(64)}.png`, "/assets/missing.js"]) {
      const response = await page.request.get(path);
      expect(response.status()).toBe(404);
      expect(response.headers()["cache-control"] ?? "").not.toContain("immutable");
    }
  });

  await test.step("ログアウトすると、書きかけを消すことを確かめ、管理画面はまたログインを求める", async () => {
    await page.goto("/admin");
    page.once("dialog", (dialog) => {
      expect(dialog.message()).toContain("ログアウトすると消えます");
      return dialog.accept();
    });
    await page.getByRole("button", { name: "ログアウト" }).click();
    await expect(page).toHaveURL(/\/admin\/login$/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login\?next=/);
  });

  await test.step("ログインを続けて試すと、しばらく止められる", async () => {
    const statuses: number[] = [];
    for (let attempt = 0; attempt < 8; attempt++) {
      const response = await page.request.post("/api/login", { data: { loginId: "nobody", password: "wrong" } });
      statuses.push(response.status());
      if (response.status() === 429) {
        expect(await response.json()).toMatchObject({ code: "TOO_MANY_REQUESTS" });
      }
    }
    expect(statuses).toContain(401);
    expect(statuses).toContain(429);
  });
});
