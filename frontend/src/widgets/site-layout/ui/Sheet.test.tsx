import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router";
import { expect, test } from "vitest";
import type { SectionId } from "../model/sections";
import * as screenText from "./ScreenText.css";
import { ReadingSheet } from "./Sheet";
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

test("ホームに戻るリンクは、広い画面では 1F PLAN、狭い画面ではホームと呼ぶ", () => {
  renderReadingSheet(undefined, "home");

  expect(screen.getByText("1F PLAN に戻る")).toHaveClass(screenText.wide);
  expect(screen.getByText("ホームに戻る")).toHaveClass(screenText.compact);
});

test("部屋に戻るリンクは、どの幅でも同じ名前で呼ぶ", () => {
  renderReadingSheet(undefined, "library");

  expect(screen.getByRole("link", { name: "書庫に戻る" })).toHaveAttribute("href", "/posts");
});
