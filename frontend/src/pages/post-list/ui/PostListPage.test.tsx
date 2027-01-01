import { act, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { useLocation } from "react-router";
import { expect, test } from "vitest";
import { type Book, librarySearchOf, type Shelf } from "@/entities/post";
import type { components } from "@/shared/api";
import { apiServer, renderRoutes } from "@/shared/testing";
import * as styles from "./Library.css";
import { PostListPage } from "./PostListPage";

function book(number: number, overrides: Partial<Book> = {}): Book {
  return {
    slug: `post-${number}`,
    title: `${number} 番目に公開した記事の題名`,
    tags: ["java"],
    firstPublishedAt: "2026-11-30T15:00:00Z",
    length: 1000,
    ...overrides,
  };
}

function books(from: number, to: number): Book[] {
  return Array.from({ length: to - from + 1 }, (_, index) => book(from + index));
}

function serveShelves(shelves: readonly Book[][], tags: string[] = ["java", "infra"]) {
  apiServer.use(
    http.get("*/api/shelf", ({ request }) => {
      const params = new URL(request.url).searchParams;
      const number = Number(params.get("number") ?? shelves.length);
      return HttpResponse.json({
        number,
        count: shelves.length,
        books: shelves[number - 1] ?? [],
        tags,
      } satisfies Shelf);
    }),
  );
}

function OpenedPost() {
  return <p>戻る先は {`「${librarySearchOf(useLocation().state)}」`}</p>;
}

function renderPostList(url = "/posts") {
  renderRoutes(
    [
      { path: "/posts", Component: PostListPage },
      { path: "/posts/:slug", Component: OpenedPost },
    ],
    url,
  );
}

function spines() {
  return within(screen.getByRole("region", { name: "本棚" })).queryAllByRole("link");
}

function rowsOf(name: string) {
  return within(screen.getByRole("list", { name })).getAllByRole("listitem");
}

function shelfNav() {
  return within(screen.getByRole("navigation", { name: "棚を移る" }));
}

test("開くといちばん新しい棚を出し、本を古い順に 8 冊ずつ 3 段に並べる", async () => {
  serveShelves([books(1, 24), books(25, 34)]);

  renderPostList();

  expect(await screen.findByText("棚 2 / 2")).toBeVisible();
  expect(within(screen.getByRole("list", { name: "1 段目" })).getAllByRole("link")).toHaveLength(8);
  expect(within(screen.getByRole("list", { name: "2 段目" })).getAllByRole("link")).toHaveLength(2);
  expect(within(screen.getByRole("list", { name: "3 段目" })).queryAllByRole("link")).toHaveLength(0);
  expect(spines()[0]).toHaveAttribute("href", "/posts/post-25");
  expect(screen.getByRole("heading", { level: 1, name: "記事" })).toBeVisible();
});

test("背表紙の題名は 10 字で省略し、読み上げには全部の題名を渡す", async () => {
  serveShelves([[book(1, { title: "1台ずつ入れ替えて、止めずに更新する" })]]);

  renderPostList();
  await screen.findByRole("list", { name: "この棚の本" });

  expect(spines()[0]).toHaveTextContent("1台ずつ入れ替えて、…");
  expect(spines()[0]).toHaveAccessibleName("1台ずつ入れ替えて、止めずに更新する");
});

test("一覧には、出ている棚と同じ本を新しい順に、公開日、タグと一緒に並べる", async () => {
  serveShelves([[book(1), book(2, { title: "新しい記事", tags: ["java", "ddd"] })]]);

  renderPostList();
  await screen.findByRole("list", { name: "この棚の本" });

  const [newest, oldest] = rowsOf("この棚の本");
  expect(within(newest as HTMLElement).getByRole("link", { name: "新しい記事" })).toHaveAttribute(
    "href",
    "/posts/post-2",
  );
  expect(newest).toHaveTextContent("公開日：2026-12-01");
  expect(newest).toHaveTextContent("タグ：#java #ddd");
  expect(within(oldest as HTMLElement).getByRole("link", { name: "1 番目に公開した記事の題名" })).toBeVisible();
  expect(screen.queryByText(/post-1/)).not.toBeInTheDocument();
});

test("前の棚と次の棚へ移れ、端の棚ではその向きのリンクを出さない", async () => {
  serveShelves([books(1, 24), books(25, 48), books(49, 60)]);

  renderPostList();
  await screen.findByText("棚 3 / 3");
  expect(shelfNav().queryByRole("link", { name: "次の棚" })).not.toBeInTheDocument();
  expect(shelfNav().getByRole("link", { name: "前の棚" })).toHaveAttribute("href", "/posts?shelf=2");

  await userEvent.click(shelfNav().getByRole("link", { name: "前の棚" }));
  expect(await screen.findByText("棚 2 / 3")).toBeVisible();
  expect(shelfNav().getByRole("link", { name: "次の棚" })).toHaveAttribute("href", "/posts");

  await userEvent.click(shelfNav().getByRole("link", { name: "前の棚" }));
  expect(await screen.findByText("棚 1 / 3")).toBeVisible();
  expect(shelfNav().queryByRole("link", { name: "前の棚" })).not.toBeInTheDocument();
  expect(spines()[0]).toHaveAttribute("href", "/posts/post-1");
});

test("端の棚に着いて、押したリンクが消えても、フォーカスを棚の番号に残す", async () => {
  serveShelves([books(1, 24), books(25, 48), books(49, 60)]);

  renderPostList("/posts?shelf=2");
  await screen.findByText("棚 2 / 3");
  act(() => shelfNav().getByRole("link", { name: "前の棚" }).focus());
  await userEvent.keyboard("{Enter}");

  expect(await screen.findByText("棚 1 / 3")).toHaveFocus();
});

test("新しい棚の 1 段目が埋まるまでは、前の棚の新しい本を 5 冊、一覧に足す", async () => {
  serveShelves([books(1, 24), books(25, 25)]);

  renderPostList();

  const previous = await screen.findByRole("list", { name: "前の棚の新しい本" });
  expect(
    within(previous)
      .getAllByRole("link")
      .map((link) => link.getAttribute("href")),
  ).toEqual(["/posts/post-24", "/posts/post-23", "/posts/post-22", "/posts/post-21", "/posts/post-20"]);
  expect(rowsOf("この棚の本")).toHaveLength(1);
  expect(screen.getByRole("link", { name: "前の棚の本をすべて見る" })).toHaveAttribute("href", "/posts?shelf=1");
});

test("1 段目が埋まったら、前の棚の本は足さない", async () => {
  serveShelves([books(1, 24), books(25, 32)]);

  renderPostList();
  await screen.findByRole("list", { name: "この棚の本" });

  expect(screen.queryByRole("list", { name: "前の棚の新しい本" })).not.toBeInTheDocument();
});

test("まだない棚の URL では、いちばん新しい棚へ案内する", async () => {
  serveShelves([books(1, 3)]);

  renderPostList("/posts?shelf=9");

  expect(await screen.findByText("この棚はまだありません。")).toBeVisible();
  await userEvent.click(screen.getByRole("link", { name: "いちばん新しい棚を見る" }));
  expect(await screen.findByRole("region", { name: "本棚" })).toBeVisible();
});

test("棚が 1 つのうちは、棚の番号も、一覧の見出しも出さない", async () => {
  serveShelves([books(1, 3)]);

  renderPostList();

  expect(await screen.findByRole("list", { name: "この棚の本" })).toBeVisible();
  expect(screen.queryByRole("navigation", { name: "棚を移る" })).not.toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "この棚の本" })).not.toBeInTheDocument();
});

test("棚が 2 つになったら、一覧に見出しを付けて、どの棚の本かを示す", async () => {
  serveShelves([books(1, 24), books(25, 25)]);

  renderPostList();

  expect(await screen.findByRole("heading", { level: 2, name: "この棚の本" })).toBeVisible();
  expect(await screen.findByRole("heading", { level: 2, name: "前の棚の新しい本" })).toBeVisible();
});

test("棚の番号として読めない URL では、いちばん新しい棚を出す", async () => {
  serveShelves([books(1, 24), books(25, 34)]);

  renderPostList("/posts?shelf=first");

  expect(await screen.findByText("棚 2 / 2")).toBeVisible();
});

const first = "1 番目に公開した記事の題名";
const second = "2 番目に公開した記事の題名";

async function renderTwoBooks() {
  serveShelves([books(1, 2)]);
  renderPostList();
  await screen.findByRole("list", { name: "この棚の本" });
}

function spineOf(title: string) {
  return within(screen.getByRole("region", { name: "本棚" })).getByRole("link", { name: title });
}

function rowOf(title: string) {
  return within(screen.getByRole("list", { name: "この棚の本" })).getByRole("link", { name: title });
}

function expectPulled(title: string) {
  expect(spineOf(title).firstElementChild).toHaveClass(styles.pulled);
  expect(rowOf(title).closest("li")).toHaveClass(styles.rowSelected);
}

function expectNothingPulled() {
  for (const title of [first, second]) {
    expect(spineOf(title).firstElementChild).not.toHaveClass(styles.pulled);
    expect(rowOf(title).closest("li")).not.toHaveClass(styles.rowSelected);
  }
}

test.each([
  ["本", () => spineOf(first)],
  ["一覧の行", () => rowOf(first)],
])("%sにマウスを乗せている間だけ本を引き出し、外れたら元に戻す", async (_, target) => {
  await renderTwoBooks();
  expectNothingPulled();

  await userEvent.hover(target());
  expectPulled(first);

  await userEvent.unhover(target());
  expectNothingPulled();
});

test.each([
  ["本", () => spineOf(first)],
  ["一覧の行", () => rowOf(first)],
])("キーボードで%sを選んでいる間だけ本を引き出し、フォーカスが外れたら元に戻す", async (_, target) => {
  await renderTwoBooks();
  const user = userEvent.setup();
  while (document.activeElement !== target()) {
    await user.tab();
  }
  expectPulled(first);

  act(() => target().blur());
  expectNothingPulled();
});

test("マウスとキーボードが別の本を選んでいたら、マウスの本を出し、外れたらキーボードの本に戻す", async () => {
  await renderTwoBooks();
  const user = userEvent.setup();
  while (document.activeElement !== spineOf(first)) {
    await user.tab();
  }

  await user.hover(spineOf(second));
  expectPulled(second);
  expect(spineOf(first).firstElementChild).not.toHaveClass(styles.pulled);

  await user.unhover(spineOf(second));
  expectPulled(first);
});

test("指で触れただけでは、本を引き出さない", async () => {
  await renderTwoBooks();

  await userEvent.pointer({ target: spineOf(first), keys: "[TouchA>]" });

  expectNothingPulled();
});

test("棚から開いた記事に、どの棚とタグから来たかを渡す", async () => {
  serveShelves([books(1, 24), books(25, 34)]);

  renderPostList("/posts?tag=java&shelf=1");
  await screen.findByRole("list", { name: "この棚の本" });
  await userEvent.click(rowOf(first));

  expect(await screen.findByText("戻る先は 「?tag=java&shelf=1」")).toBeVisible();
});

test("URL のタグで絞り込み、棚を移ってもタグを残す", async () => {
  const requested: (string | null)[] = [];
  apiServer.use(
    http.get("*/api/shelf", ({ request }) => {
      requested.push(new URL(request.url).searchParams.get("tag"));
      return HttpResponse.json({
        number: 2,
        count: 2,
        books: books(25, 34),
        tags: ["infra", "java"],
      } satisfies Shelf);
    }),
  );

  renderPostList("/posts?tag=java");
  await screen.findByText("棚 2 / 2");

  expect(new Set(requested)).toEqual(new Set(["java"]));
  const filter = within(screen.getByRole("navigation", { name: "タグで絞り込む" }));
  expect(filter.getAllByRole("link").map((chip) => chip.textContent)).toEqual(["すべて", "#infra", "#java"]);
  expect(filter.getByRole("link", { name: "#java" })).toHaveAttribute("aria-current", "page");
  expect(filter.getByRole("link", { name: "すべて" })).toHaveAttribute("href", "/posts");
  expect(filter.getByRole("link", { name: "すべて" })).not.toHaveAttribute("aria-current");
  expect(shelfNav().getByRole("link", { name: "前の棚" })).toHaveAttribute("href", "/posts?tag=java&shelf=1");
});

test("タグを替えたら、新しいタグの棚が届くまで前のタグの本を出さない", async () => {
  let deliverInfra: () => void = () => {};
  const infraArrived = new Promise<void>((resolve) => {
    deliverInfra = resolve;
  });
  apiServer.use(
    http.get("*/api/shelf", async ({ request }) => {
      const tag = new URL(request.url).searchParams.get("tag");
      if (tag === "infra") {
        await infraArrived;
      }
      return HttpResponse.json({
        number: 2,
        count: 2,
        books: tag === "infra" ? [book(40, { title: "infra の記事", tags: ["infra"] })] : books(25, 34),
        tags: ["java", "infra"],
      } satisfies Shelf);
    }),
  );

  renderPostList("/posts?tag=java");
  await screen.findByText("棚 2 / 2");
  const filter = within(screen.getByRole("navigation", { name: "タグで絞り込む" }));
  await userEvent.click(filter.getByRole("link", { name: "#infra" }));

  expect(await screen.findByText("読み込んでいます")).toBeVisible();
  expect(screen.queryByRole("region", { name: "本棚" })).not.toBeInTheDocument();
  expect(screen.queryByRole("navigation", { name: "棚を移る" })).not.toBeInTheDocument();
  expect(filter.getAllByRole("link").map((chip) => chip.textContent)).toEqual(["すべて", "#java", "#infra"]);
  expect(filter.getByRole("link", { name: "#infra" })).toHaveAttribute("aria-current", "page");

  deliverInfra();
  expect(await screen.findByRole("region", { name: "本棚" })).toBeVisible();
  expect(spines().map((spine) => spine.getAttribute("href"))).toEqual(["/posts/post-40"]);
});

test("記事がなければ、空の棚を出してそう表示する", async () => {
  serveShelves([[]], []);

  renderPostList();

  expect(await screen.findByText("まだ記事はありません")).toBeVisible();
  expect(screen.getByRole("region", { name: "本棚" })).toBeVisible();
  expect(spines()).toHaveLength(0);
});

const internalError = () =>
  HttpResponse.json(
    { title: "Internal Server Error", status: 500, code: "INTERNAL_ERROR" } satisfies components["schemas"]["Problem"],
    { status: 500 },
  );

test("一時的に読み込めなくても、やり直して表示する", async () => {
  serveShelves([books(1, 1)]);
  apiServer.use(http.get("*/api/shelf", internalError, { once: true }));

  renderPostList();

  expect(await screen.findByRole("list", { name: "この棚の本" })).toBeVisible();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("やり直しても読み込めなければ知らせる", async () => {
  apiServer.use(http.get("*/api/shelf", internalError));

  renderPostList();

  expect(await screen.findByRole("alert")).toHaveTextContent("記事を読み込めませんでした");
});
