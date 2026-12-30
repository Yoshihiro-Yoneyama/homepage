import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { headingsOf } from "./headings";
import { Markdown } from "./Markdown";

const source = [
  "# 大見出し",
  "## はじめに",
  "```\n## コードの中\n```",
  "### `record` と **型**",
  "> ## 引用の中",
  "##",
  "## おわりに[^1]",
  "[^1]: 脚注です。",
].join("\n\n");

test("本文の ## と ### から、文字だけの見出しを順番に取り出す", () => {
  expect(headingsOf(source).map(({ depth, text }) => [depth, text])).toEqual([
    [2, "はじめに"],
    [3, "record と 型"],
    [2, "引用の中"],
    [2, "おわりに"],
  ]);
});

test("取り出した見出しの id は、表示した見出しの id と同じになる", async () => {
  render(<Markdown source={source} />);
  await screen.findByRole("heading", { name: "はじめに" });

  headingsOf(source).forEach(({ id, text }) => {
    expect(document.getElementById(id)).toHaveTextContent(text);
  });
});

test("見出しのない本文では、何も取り出さない", () => {
  expect(headingsOf("本文だけです。")).toEqual([]);
});
