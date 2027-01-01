import { screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterAll, beforeAll, expect, test } from "vitest";
import { renderRoutes } from "@/shared/testing";
import { WorkPage } from "./WorkPage";

const { prototype } = HTMLDialogElement;
const original = { showModal: prototype.showModal, close: prototype.close };

beforeAll(() => {
  Object.assign(prototype, {
    showModal(this: HTMLDialogElement) {
      this.open = true;
    },
    close(this: HTMLDialogElement) {
      this.open = false;
      this.dispatchEvent(new Event("close"));
    },
  });
});

afterAll(() => {
  Object.assign(prototype, original);
});

function renderWork() {
  renderRoutes([{ path: "/work", Component: WorkPage }], "/work");
}

function thisSite() {
  return within(screen.getByRole("region", { name: "このサイトの構成" }));
}

test("アトリエの図面に、見出し、Home への戻り道、図面の番号を出す", () => {
  renderWork();

  expect(screen.getByRole("heading", { level: 1, name: "実績" })).toBeVisible();
  expect(screen.getByRole("link", { name: "Homeに戻る" })).toHaveAttribute("href", "/");
  expect(screen.getByText("SHEET A-102 — ATELIER / S=1:100")).toBeVisible();
});

test("1 件目の実績として、このサイトの期間、担当、技術スタックを表で並べる", () => {
  renderWork();

  expect(thisSite().getByRole("heading", { level: 2, name: "このサイトの構成" })).toBeVisible();
  const rows = thisSite()
    .getAllByRole("term")
    .map((term) => [term.textContent, term.nextElementSibling?.textContent]);
  expect(rows).toEqual([
    ["期間", "2026-11 〜"],
    ["担当", "設計、開発、運用(個人)"],
    ["BACKEND", "Java 25, Spring Boot"],
    ["FRONTEND", "TypeScript, React, React Router, vanilla-extract"],
    ["DATA", "PostgreSQL, Flyway, jOOQ"],
    ["INFRA", "Docker Compose, nginx, traefik, Raspberry Pi 5, Cloudflare Tunnel, Cloudflare Access"],
    ["BACKUP", "restic, Cloudflare R2"],
    ["MONITORING", "Prometheus, Grafana, Loki"],
    ["TEST", "Vitest, Playwright, ArchUnit, Testcontainers"],
  ]);
});

test("GitHub のコードを別のタブで開くリンクを出す", () => {
  renderWork();

  const github = thisSite().getByRole("link", { name: "GitHub でコードを見る" });
  expect(github).toHaveAttribute("href", "https://github.com/Yoshihiro-Yoneyama/homepage");
  expect(github).toHaveAttribute("target", "_blank");
  expect(github).toHaveAttribute("rel", "noopener noreferrer");
});

test("詳細を、見出しと説明で並べる", () => {
  renderWork();

  expect(thisSite().getByRole("heading", { level: 3, name: "詳細" })).toBeVisible();
  const details = thisSite().getAllByRole("heading", { level: 4 });
  expect(details.map((detail) => detail.textContent)).toEqual([
    "イベントソーシングと CQRS",
    "Raspberry Pi で動かす",
    "管理画面から書く",
    "入口を開けずに公開する",
    "止めずに入れ替える",
  ]);
  expect(details[1]?.nextElementSibling).toHaveTextContent(
    "Raspberry Pi 5 で、Docker Compose のコンテナをまとめて動かします。",
  );
});

test("構成図は、全部を載せた図と、狭い画面のための簡単な図を、どちらも文章の説明を付けて出す", () => {
  renderWork();

  expect(thisSite().getByAltText(/^このサイトの構成図。/)).toHaveAttribute("src", expect.stringMatching(/site\.svg$/));
  expect(thisSite().getByAltText(/^このサイトの構成図を簡単にしたもの。/)).toHaveAttribute(
    "src",
    expect.stringMatching(/site-compact\.svg$/),
  );
});

async function openWholeFigure() {
  renderWork();
  await userEvent.click(screen.getByText("監視やデプロイも入った全部の図を開く"));
  return within(screen.getByRole("dialog", { name: "このサイトの構成" }));
}

test("全部の図を画面いっぱいに開き、閉じるボタンで元のページに戻る", async () => {
  const dialog = await openWholeFigure();

  expect(dialog.getByText(/^このサイトの構成図。/)).toBeInTheDocument();

  await userEvent.click(dialog.getByRole("button", { name: "閉じる" }));

  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("開いた図は、押すと 3 倍に拡大し、もう一度押すと全体に戻る", async () => {
  const dialog = await openWholeFigure();
  const figure = dialog.getByRole("button", { name: "押した所を拡大する" });

  expect(figure).toHaveStyle({ width: "100%" });

  await userEvent.click(figure);

  expect(figure).toHaveAccessibleName("全体に戻す");
  expect(figure).toHaveStyle({ width: "300%" });

  await userEvent.click(figure);

  expect(figure).toHaveStyle({ width: "100%" });
});

test("＋ と − のボタンで、1 段ずつ拡大と縮小をする", async () => {
  const dialog = await openWholeFigure();
  const figure = dialog.getByRole("button", { name: "押した所を拡大する" });

  await userEvent.click(dialog.getByRole("button", { name: "拡大" }));

  expect(figure).toHaveStyle({ width: "200%" });

  await userEvent.click(dialog.getByRole("button", { name: "縮小" }));

  expect(figure).toHaveStyle({ width: "100%" });
});
