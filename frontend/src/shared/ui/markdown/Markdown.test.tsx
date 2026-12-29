import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { Markdown } from "./Markdown";

test("見出しと段落を表示する", async () => {
  render(<Markdown source={"## 設計の方針\n\n本文です。"} />);

  expect(await screen.findByRole("heading", { level: 2, name: "設計の方針" })).toBeVisible();
  expect(screen.getByText("本文です。")).toBeVisible();
});

test("1 回の改行は、段落を分けずに改行として表示する", async () => {
  const { container } = render(<Markdown source={"1 行目です。\n2 行目です。\n\n次の段落です。"} />);

  await screen.findByText("次の段落です。");
  const paragraphs = container.querySelectorAll("p");
  expect(paragraphs).toHaveLength(2);
  expect(paragraphs[0]?.querySelectorAll("br")).toHaveLength(1);
  expect(paragraphs[0]).toHaveTextContent("1 行目です。 2 行目です。");
});

test("コードブロックの中の改行は、そのまま残す", async () => {
  const { container } = render(<Markdown source={"```\n1 行目\n2 行目\n```"} />);

  await screen.findByText(/1 行目/);
  expect(container.querySelector("pre")?.textContent).toBe("1 行目\n2 行目\n");
  expect(container.querySelector("pre br")).toBeNull();
});

test("コードブロックを言語に合わせて色分けする", async () => {
  const { container } = render(<Markdown source={"```java\npublic record Post(String title) {}\n```"} />);

  await screen.findByText("public");
  expect(container.querySelector("pre.shiki")).not.toBeNull();
  expect(screen.getByText("public")).toHaveStyle({ color: "#fec93b" });
  expect(screen.getByText("String")).toHaveStyle({ color: "#ffffff", fontWeight: "700" });
});

test("言語がないコードや、知らない言語のコードもそのまま表示する", async () => {
  render(
    <Markdown
      source={
        "```\nplain text\n```\n\n```brainfuck\n+[-->-[>>+>-----<<]<--<---]\n```\n\n```constructor\nnew Object()\n```"
      }
    />,
  );

  expect(await screen.findByText("plain text")).toBeVisible();
  expect(screen.getByText("+[-->-[>>+>-----<<]<--<---]")).toBeVisible();
  expect(screen.getByText("new Object()")).toBeVisible();
});

test("本文に書かれた HTML は要素にしない", async () => {
  const { container } = render(
    <Markdown source={'前の段落\n\n<script>alert("x")</script>\n\n<img src="x" onerror="alert(1)">\n\n後の段落'} />,
  );

  await screen.findByText("後の段落");
  expect(container.querySelector("script")).toBeNull();
  expect(container.querySelector("img")).toBeNull();
});

test("javascript: のリンクは href を持たない", async () => {
  render(<Markdown source={"[押してください](javascript:alert(1))"} />);

  const text = await screen.findByText("押してください");
  expect(text.closest("a")?.getAttribute("href") ?? "").not.toMatch(/javascript:/i);
});

test("外部へのリンクは別のタブで開き、開いた側に参照を渡さない", async () => {
  render(<Markdown source={"[README](https://example.com/readme) と [記事](/posts/first)"} />);

  const external = await screen.findByRole("link", { name: "README" });
  expect(external).toHaveAttribute("target", "_blank");
  expect(external).toHaveAttribute("rel", "noopener noreferrer");
  expect(screen.getByRole("link", { name: "記事" })).not.toHaveAttribute("target");
});

test("表を表示する", async () => {
  render(<Markdown source={"| 層 | 書き方 |\n| --- | --- |\n| domain | Optional |"} />);

  expect(await screen.findByRole("table")).toBeVisible();
  expect(screen.getByRole("cell", { name: "Optional" })).toBeVisible();
});

test("本文から作る id には接頭辞を付け、ページの要素の id と衝突させない", async () => {
  const { container } = render(<Markdown source={"本文[^note]\n\n[^note]: 補足です。"} />);

  await screen.findByText("補足です。", { exact: false });
  const ids = Array.from(container.querySelectorAll("[id]"), (element) => element.id);
  expect(ids.length).toBeGreaterThan(0);
  expect(ids.every((id) => id.startsWith("user-content-"))).toBe(true);
});

test("脚注のリンクは、ページの中の脚注と、本文の参照の位置へ飛ぶ", async () => {
  const { container } = render(<Markdown source={"本文[^note]\n\n[^note]: 補足です。"} />);

  await screen.findByText("補足です。", { exact: false });
  const fragments = Array.from(container.querySelectorAll("a[href^='#']"), (link) => link.getAttribute("href") ?? "");
  expect(fragments.length).toBeGreaterThanOrEqual(2);
  for (const fragment of fragments) {
    expect(document.getElementById(decodeURIComponent(fragment.slice(1)))).not.toBeNull();
  }
});

test("自分のサイトの画像は遅延読み込みで表示する", async () => {
  const url = `/images/${"a".repeat(64)}.jpg`;
  render(<Markdown source={`![構成図](${url})`} />);

  const image = await screen.findByRole("img", { name: "構成図" });
  expect(image).toHaveAttribute("src", url);
  expect(image).toHaveAttribute("loading", "lazy");
});

test("外部のサイトの画像は読み込まず、説明だけを表示する", async () => {
  const { container } = render(
    <Markdown
      source={`![追跡用](https://tracker.example/pixel.png)\n\n![似せた URL](https://tracker.example/images/${"a".repeat(64)}.png)\n\n![相対](../images/x.png)\n\n後の段落`}
    />,
  );

  await screen.findByText("後の段落");
  expect(container.querySelector("img")).toBeNull();
  expect(screen.getByText("[画像: 追跡用]")).toBeVisible();
  expect(screen.getByText("[画像: 似せた URL]")).toBeVisible();
});
