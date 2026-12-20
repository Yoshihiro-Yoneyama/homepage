import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { expect, test } from "vitest";
import { WorkPage } from "./WorkPage";

function renderWork() {
  render(
    <MemoryRouter>
      <WorkPage />
    </MemoryRouter>,
  );
}

// The tooltip's CSS shows it only for a marker that is aria-expanded (or under a hovering mouse), and jsdom has no CSS,
// so the tests read what the marker announces and what it points at.
function marker(number: number) {
  return screen.getByRole("button", { name: new RegExp(`^${number} `) });
}

function explanationOf(button: HTMLElement) {
  return document.getElementById(button.getAttribute("aria-controls") ?? "");
}

test("工房の図面に、見出し、WHAT と WHERE と HOW、1F PLAN への戻り道を出す", () => {
  renderWork();

  expect(screen.getByRole("heading", { level: 1, name: "工房 — このサイトの構成" })).toBeVisible();
  expect(screen.getByRole("link", { name: "1F PLAN に戻る" })).toHaveAttribute("href", "/");
  expect(screen.getByText("SHEET A-101 — WORKSHOP / このサイトの平面図")).toBeVisible();
  const facts = screen.getAllByRole("term").map((term) => [term.textContent, term.nextElementSibling?.textContent]);
  expect(facts).toEqual([
    ["WHAT", "管理画面付きの個人サイト"],
    ["WHERE", "Raspberry Pi 5（Cloudflare Tunnel で公開）"],
    ["HOW", "Docker Compose でコンテナを並べる"],
  ]);
});

test("GitHub のコードを別のタブで開くリンクを出す", () => {
  renderWork();

  const github = screen.getByRole("link", { name: "GitHub でコードを見る" });
  expect(github).toHaveAttribute("href", "https://github.com/Yoshihiro-Yoneyama/homepage");
  expect(github).toHaveAttribute("target", "_blank");
  expect(github).toHaveAttribute("rel", "noopener noreferrer");
});

test("サイトの平面図を 1 枚の絵として読ませ、家具の 7 つの番号を、番号と意味で読ませる", () => {
  renderWork();

  expect(screen.getByRole("img", { name: /^このサイトの構成を建物の平面図にしたもの。/ })).toBeVisible();
  expect(screen.getAllByRole("button").map((button) => button.getAttribute("aria-label"))).toEqual([
    "1 受付の机、traefik: 行き先を振り分ける",
    "2 カウンター、nginx: 画面を配る",
    "3 書く机、Command: 書くのは1人",
    "4 読む机、Query: 読むのは大勢",
    "5 長い書架、イベントストア: 追記していく",
    "6 短い書架、読み取りモデル: 読む用の写し",
    "7 画面、monitoring: 状態を見張る",
  ]);
  expect(screen.getByText("黄色の番号に触れると、家具が表す仕組みが出ます")).toBeVisible();
});

test("番号を押すと、その家具の説明を開き、もう一度押すと閉じる", async () => {
  renderWork();
  const first = marker(1);

  expect(first).toHaveAttribute("aria-expanded", "false");

  await userEvent.click(first);

  expect(first).toHaveAttribute("aria-expanded", "true");
  expect(explanationOf(first)).toHaveTextContent("受付の机 — traefik: 行き先を振り分ける");
  expect(explanationOf(first)).toHaveAttribute("aria-hidden", "true");

  await userEvent.click(first);

  expect(first).toHaveAttribute("aria-expanded", "false");
});

test("ほかの番号を押すと、開いていた説明を閉じて、その番号の説明だけを開く", async () => {
  renderWork();

  await userEvent.click(marker(1));
  await userEvent.click(marker(2));

  expect(marker(1)).toHaveAttribute("aria-expanded", "false");
  expect(marker(2)).toHaveAttribute("aria-expanded", "true");
});

test("番号の外を押すと、開いていた説明を閉じる", async () => {
  renderWork();

  await userEvent.click(marker(5));
  // Safari does not focus a pressed button, so the marker keeps no focus to lose: only the press itself can close it.
  fireEvent.pointerDown(screen.getByRole("img"));

  expect(marker(5)).toHaveAttribute("aria-expanded", "false");
});

test("キーボードで番号に移ると説明を開き、次の番号へ移るとそちらに替わり、Escape で閉じる", async () => {
  renderWork();

  act(() => screen.getByRole("link", { name: "GitHub でコードを見る" }).focus());
  await userEvent.tab();

  expect(marker(1)).toHaveFocus();
  expect(marker(1)).toHaveAttribute("aria-expanded", "true");

  await userEvent.tab();

  expect(marker(1)).toHaveAttribute("aria-expanded", "false");
  expect(marker(2)).toHaveAttribute("aria-expanded", "true");

  await userEvent.keyboard("{Escape}");

  expect(marker(2)).toHaveFocus();
  expect(marker(2)).toHaveAttribute("aria-expanded", "false");
});

test("図面の下に、4 つの DETAIL を見出しと一行の説明で並べる", () => {
  renderWork();

  const titles = screen.getAllByRole("heading", { level: 2 });
  expect(titles.map((title) => [title.previousElementSibling?.textContent, title.textContent])).toEqual([
    ["DETAIL 01", "イベントソーシングと CQRS"],
    ["DETAIL 02", "Raspberry Pi で動かす"],
    ["DETAIL 03", "管理画面から書く"],
    ["DETAIL 04", "入口を開けずに公開する"],
  ]);
  expect(
    within(titles[1]?.parentElement ?? document.body).getByText(
      "Raspberry Pi 5 で、Docker Compose のコンテナをまとめて動かします",
    ),
  ).toBeVisible();
});
