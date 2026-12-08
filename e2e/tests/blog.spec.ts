import { expect, type Page, test } from "@playwright/test";

const loginId = process.env["ADMIN_LOGIN_ID"] ?? "";
const password = process.env["E2E_ADMIN_PASSWORD"] ?? "";

async function reloadUntil(page: Page, check: () => Promise<void>) {
  await expect(async () => {
    await page.reload();
    await check();
  }).toPass({ timeout: 30_000, intervals: [500, 1000, 2000] });
}

test("書いた記事を公開すると読者に見え、非公開にすると見えなくなる", async ({ page }) => {
  test.skip(loginId === "" || password === "", "scripts/run.sh から実行してください");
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

  await test.step("下書きを保存して公開する", async () => {
    await page.getByRole("link", { name: "新しい記事を書く" }).click();
    await page.getByLabel("タイトル").fill(title);
    await page.getByLabel("slug").fill(slug);
    await page.getByLabel("タグ").fill("e2e playwright");
    await page
      .getByLabel("本文（Markdown）")
      .fill("E2E の本文です。\n\n## 見出し\n\n```java\npublic record Post(String title) {}\n```\n");
    await page.getByRole("button", { name: "下書きとして保存する" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "記事を編集" })).toBeVisible();
    await expect(page.getByText("下書き", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "公開する" }).click();
    await expect(page.getByText("公開中", { exact: true })).toBeVisible();
  });

  await test.step("読者の一覧と記事に表示される", async () => {
    await page.goto("/");
    await reloadUntil(page, () => expect(page.getByRole("link", { name: title })).toBeVisible({ timeout: 1000 }));
    await page.getByRole("link", { name: title }).click();
    await expect(page).toHaveURL(`/posts/${slug}`);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "見出し" })).toBeVisible();
    await expect(page.locator("pre.shiki")).toContainText("public record Post");
    await expect(page).toHaveTitle(`${title} | yoneyama.dev`);
  });

  await test.step("タグで絞り込める", async () => {
    await page.getByRole("link", { name: "#playwright" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("タグ #playwright の記事");
    await expect(page.getByRole("link", { name: title })).toBeVisible();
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

  await test.step("ログアウトすると、管理画面はまたログインを求める", async () => {
    await page.goto("/admin");
    await page.getByRole("button", { name: "ログアウト" }).click();
    await expect(page).toHaveURL(/\/admin\/login$/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login\?next=/);
  });
});
