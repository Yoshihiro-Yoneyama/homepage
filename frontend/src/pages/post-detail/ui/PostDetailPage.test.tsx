import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { expect, test, vi } from "vitest";
import { type PublishedPost, rememberLibrary } from "@/entities/post";
import { PostDetailPage } from "./PostDetailPage";

const post: PublishedPost = {
  slug: "first-post",
  title: "はじめての記事",
  body: "## 見出し\n\n本文です。",
  tags: ["java"],
  firstPublishedAt: "2026-12-01T00:00:00Z",
  updatedAt: "2026-12-01T09:00:00Z",
};

function renderPost(value: PublishedPost, state: unknown = null) {
  render(
    <MemoryRouter initialEntries={[{ pathname: "/posts/first-post", state }]}>
      <PostDetailPage post={value} />
    </MemoryRouter>,
  );
}

test("タイトル、公開日、タグ、本文を表示する", async () => {
  renderPost(post);

  expect(screen.getByRole("heading", { level: 1, name: "はじめての記事" })).toBeVisible();
  expect(screen.getByText("2026-12-01")).toBeVisible();
  expect(screen.getByRole("link", { name: "#java" })).toBeVisible();
  expect(await screen.findByRole("heading", { level: 2, name: "見出し" })).toBeVisible();
});

test("公開した日と同じ日の更新は更新日として表示しない", () => {
  renderPost(post);

  expect(screen.queryByText("更新", { exact: false })).not.toBeInTheDocument();
});

test("公開する前の日に直した下書きは、更新日として表示しない", () => {
  renderPost({ ...post, updatedAt: "2026-11-30T00:00:00Z" });

  expect(screen.queryByText("更新", { exact: false })).not.toBeInTheDocument();
});

test("公開した後の日に更新していれば更新日を表示する", () => {
  renderPost({ ...post, updatedAt: "2026-12-05T00:00:00Z" });

  expect(screen.getByText("2026-12-05").closest("span")).toHaveTextContent("2026-12-05 更新");
});

test("記事の図面には、書庫に戻るリンクと slug の図面番号が付く", () => {
  renderPost(post);

  expect(screen.getByRole("link", { name: "書庫に戻る" })).toHaveAttribute("href", "/posts");
  expect(screen.getByText("first-post — DETAIL")).toBeVisible();
  expect(screen.queryByRole("link", { name: /前の記事|次の記事/ })).not.toBeInTheDocument();
});

test("棚から開いた記事では、書庫に戻るリンクが元の棚とタグに戻る", () => {
  renderPost(post, rememberLibrary("?tag=java&shelf=2"));

  expect(screen.getByRole("link", { name: "書庫に戻る" })).toHaveAttribute("href", "/posts?tag=java&shelf=2");
});

const longPost: PublishedPost = { ...post, body: "## はじめに\n\n本文です。\n\n### 補足\n\n補足です。\n\n## おわりに" };

function contents() {
  return within(screen.getByRole("navigation", { name: "目次" }));
}

test("見出しが 2 つ以上ある記事には、見出しへのリンクを並べた目次を出す", () => {
  renderPost(longPost);

  const links = contents().getAllByRole("link");
  expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
    ["はじめに", "/posts/first-post#section-1"],
    ["補足", "/posts/first-post#section-2"],
    ["おわりに", "/posts/first-post#section-3"],
  ]);
});

test("見出しが 1 つの記事には、目次を出さない", () => {
  renderPost(post);

  expect(screen.queryByRole("navigation", { name: "目次" })).not.toBeInTheDocument();
});

test("目次で見出しへ移ると、フォーカスも移り、書庫に戻るリンクは元の棚のまま変わらない", async () => {
  renderPost(longPost, rememberLibrary("?tag=java&shelf=2"));
  const heading = await screen.findByRole("heading", { level: 2, name: "おわりに" });

  await userEvent.click(contents().getByRole("link", { name: "おわりに" }));

  expect(heading).toHaveFocus();
  expect(screen.getByRole("link", { name: "書庫に戻る" })).toHaveAttribute("href", "/posts?tag=java&shelf=2");
});

test("読み進めると、今読んでいる見出しが目次で変わる", async () => {
  renderPost(longPost);
  await screen.findByRole("heading", { level: 2, name: "おわりに" });
  expect(contents().getByRole("link", { current: "location" })).toHaveTextContent("はじめに");

  vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(10_000);
  ["section-1", "section-2", "section-3"].forEach((id, index) => {
    const heading = document.getElementById(id) ?? document.body;
    vi.spyOn(heading, "getBoundingClientRect").mockReturnValue(new DOMRect(0, index * 600 - 600, 0, 0));
  });
  fireEvent.scroll(window);

  expect(contents().getByRole("link", { current: "location" })).toHaveTextContent("補足");
});
