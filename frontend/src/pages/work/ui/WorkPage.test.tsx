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

test("ページの名前、実績の名前、いちばん見せたい設計の判断の順に見出しを並べる", () => {
  renderWork();

  const headings = screen.getAllByRole("heading").map((heading) => [heading.tagName, heading.textContent]);
  expect(headings).toEqual([
    ["H1", "実績"],
    ["H2", "このホームページ"],
    ["H3", "記事だけ、上書きしないで保存しています"],
    ["H3", "サーバーを2台にして、更新中も止めない"],
    ["H3", "バックアップから戻せることを確かめた"],
    ["H3", "全体の構成"],
  ]);
});

test("設計の判断に、記事 1 本ぶんの出来事を起きた順に並べ、コードの中の名前を添える", () => {
  renderWork();

  expect(screen.getAllByRole("listitem").map((event) => event.textContent)).toEqual([
    "下書きを作った PostDrafted",
    "本文を直した PostEdited",
    "公開した PostPublished",
    "タグを変えた PostEdited",
  ]);
  expect(screen.getByText("順に足すと、今の記事になる")).toBeVisible();
});

test("コードを置いた GitHub を、別のタブで開く", () => {
  renderWork();

  const links = screen.getAllByRole("link", { name: "GitHub" });
  expect(links).toHaveLength(2);
  for (const link of links) {
    expect(link).toHaveAttribute("href", "https://github.com/Yoshihiro-Yoneyama/homepage");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  }
});

test("構成図は、全部を載せた図と、狭い画面のための簡単な図を、どちらも文章の説明を付けて出す", () => {
  renderWork();

  expect(screen.getByAltText(/^このサイトの構成図。/)).toHaveAttribute("src", expect.stringMatching(/site\.svg$/));
  expect(screen.getByAltText(/^このサイトの構成図を簡単にしたもの。/)).toHaveAttribute(
    "src",
    expect.stringMatching(/site-compact\.svg$/),
  );
});

async function openWholeFigure() {
  renderWork();
  await userEvent.click(screen.getByText("監視やデプロイも入った全部の図を開く"));
  return within(screen.getByRole("dialog", { name: "全体の構成" }));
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
