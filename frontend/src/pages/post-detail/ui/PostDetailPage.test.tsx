import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { expect, test } from "vitest";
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
