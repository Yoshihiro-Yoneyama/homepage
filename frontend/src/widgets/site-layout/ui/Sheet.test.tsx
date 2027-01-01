import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router";
import { expect, test } from "vitest";
import type { SectionId } from "../model/sections";
import { ReadingSheet, Sheet } from "./Sheet";
import * as styles from "./Sheet.css";

function renderReadingSheet(aside?: ReactNode, back: SectionId = "library") {
  render(
    <MemoryRouter>
      <ReadingSheet label="SHEET" back={back} title="見出し" aside={aside}>
        <p>本文</p>
      </ReadingSheet>
    </MemoryRouter>,
  );
  return screen.getByRole("heading", { level: 1, name: "見出し" }).parentElement;
}

test("読みもののページでは、見出しと本文を、真ん中に置いた同じ列に入れる", () => {
  const column = renderReadingSheet();

  expect(column).toHaveClass(styles.reading.alone);
  expect(column).toContainElement(screen.getByText("本文"));
});

test("本文の横に置くものがあれば、見出しと本文の列の隣に並べる", () => {
  const column = renderReadingSheet(<p>目次</p>);

  expect(column).toHaveClass(styles.reading.besideAside);
  expect(screen.getByText("目次").parentElement).toHaveClass(styles.aside);
});

test.each([
  ["reading", styles.reading.alone],
  ["full", styles.body],
] as const)("部屋のページは、column が %s なら、見出しと中身をその幅の列に入れる", (column, expected) => {
  render(
    <MemoryRouter>
      <Sheet label="SHEET" back="home" title="見出し" column={column}>
        <p>中身</p>
      </Sheet>
    </MemoryRouter>,
  );

  const container = screen.getByRole("heading", { level: 1, name: "見出し" }).parentElement;
  expect(container).toHaveClass(expected, { exact: true });
  expect(container).toContainElement(screen.getByText("中身"));
});

test.each([
  ["home", "Homeに戻る", "/"],
  ["library", "書庫に戻る", "/posts"],
] as const)("%s に戻るリンクを、「%s」と呼ぶ", (back, name, path) => {
  renderReadingSheet(undefined, back);

  expect(screen.getByRole("link", { name })).toHaveAttribute("href", path);
});
