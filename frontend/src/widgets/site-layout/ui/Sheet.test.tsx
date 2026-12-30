import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { expect, test } from "vitest";
import { Sheet, type SheetProps } from "./Sheet";
import * as styles from "./Sheet.css";

function renderSheet(props: Pick<SheetProps, "column"> = {}) {
  render(
    <MemoryRouter>
      <Sheet label="SHEET" back="home" title="見出し" {...props}>
        <p>本文</p>
      </Sheet>
    </MemoryRouter>,
  );
}

test("読みもののページでは、見出しと本文を、中央に寄せた同じ列に入れる", () => {
  renderSheet({ column: "reading" });

  const column = screen.getByRole("heading", { level: 1, name: "見出し" }).parentElement;
  expect(column).toHaveClass(styles.body.reading);
  expect(column).toContainElement(screen.getByText("本文"));
});

test("列を指定しないページでは、枠の幅いっぱいを使う", () => {
  renderSheet();

  const column = screen.getByRole("heading", { level: 1, name: "見出し" }).parentElement;
  expect(column).toHaveClass(styles.body.wide);
  expect(column).not.toHaveClass(styles.body.reading);
});
