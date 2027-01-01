import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { expect, test } from "vitest";
import type { Profile } from "@/entities/profile";
import { ProfilePage } from "./ProfilePage";

const profile: Profile = {
  name: "練習 太郎",
  bio: "練習用の自己紹介です。",
  links: [
    { label: "GitHub", url: "https://github.com/example" },
    { label: "古いサイト", url: "http://example.com" },
  ],
  career: [
    { start: "2020-04", end: null, organization: "練習株式会社", role: "バックエンドエンジニア", description: "" },
    { start: "2018-04", end: "2020-03", organization: "見本合同会社", role: "エンジニア", description: "保守" },
  ],
  updatedAt: "2026-12-01T00:00:00Z",
};

function renderProfile(value: Profile | null) {
  render(
    <MemoryRouter>
      <ProfilePage profile={value} />
    </MemoryRouter>,
  );
}

test("玄関の図面に、名前を見出しにして、自己紹介、リンク、経歴を表示する", async () => {
  renderProfile(profile);

  expect(screen.getByRole("heading", { level: 1, name: "練習 太郎" })).toBeVisible();
  expect(screen.getByText("プロフィール")).toBeVisible();
  expect(screen.getByRole("link", { name: "Homeに戻る" })).toHaveAttribute("href", "/");
  expect(await screen.findByText("練習用の自己紹介です。")).toBeVisible();
  const github = screen.getByRole("link", { name: "GitHub" });
  expect(github).toHaveAttribute("href", "https://github.com/example");
  expect(github).toHaveAttribute("rel", "noopener noreferrer");
  expect(screen.getByText("練習株式会社").closest("li")).toHaveTextContent("2020-04 〜 現在");
  expect(screen.getByText("見本合同会社").closest("li")).toHaveTextContent("2018-04 〜 2020-03");
  const career = within(screen.getByRole("region", { name: "CAREER — 経歴" })).getAllByRole("listitem");
  expect(career.map((entry) => entry.textContent)).toEqual([
    "2020-04 〜 現在練習株式会社バックエンドエンジニア",
    "2018-04 〜 2020-03見本合同会社エンジニア保守",
  ]);
});

test("自己紹介の下に、技術スタック、経歴、リンクの順に並べる", () => {
  renderProfile(profile);

  const headings = screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent);
  expect(headings).toEqual(["SKILLS — 技術スタック", "CAREER — 経歴", "LINKS — リンク"]);
});

test("技術スタックを、分野と使う技術の表にする", () => {
  renderProfile(profile);

  const stack = screen.getByRole("region", { name: "SKILLS — 技術スタック" });
  const rows = within(stack)
    .getAllByRole("term")
    .map((term) => [term.textContent, term.nextElementSibling?.textContent]);
  expect(rows).toEqual([
    ["BACKEND", "Java, Kotlin, Spring Boot"],
    ["FRONTEND", "TypeScript, React"],
    ["DATA", "PostgreSQL, Flyway, jOOQ"],
    ["INFRA", "Docker, nginx, traefik, Raspberry Pi"],
    ["DESIGN", "DDD, CQRS, UI/UX"],
    ["AI", "Claude"],
  ]);
});

test("役割も説明もない経歴は、期間と組織だけを表示する", () => {
  renderProfile({
    ...profile,
    career: [{ start: "2016-04", end: "2018-03", organization: "空欄研究室", role: "", description: "" }],
  });

  const entry = within(screen.getByRole("region", { name: "CAREER — 経歴" })).getByRole("listitem");
  expect(
    within(entry)
      .getAllByRole("paragraph")
      .map((paragraph) => paragraph.textContent),
  ).toEqual(["空欄研究室"]);
});

test("https 以外のリンクは表示しない", () => {
  renderProfile(profile);

  expect(screen.queryByRole("link", { name: "古いサイト" })).not.toBeInTheDocument();
});

test("自己紹介がまだなければそう表示する", () => {
  renderProfile(null);

  expect(screen.getByRole("heading", { level: 1, name: "プロフィール" })).toBeVisible();
  expect(screen.getByText("自己紹介はまだありません")).toBeVisible();
  expect(screen.queryByRole("region", { name: "CAREER — 経歴" })).not.toBeInTheDocument();
});
