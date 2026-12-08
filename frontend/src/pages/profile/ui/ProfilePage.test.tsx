import { render, screen } from "@testing-library/react";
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

test("名前、自己紹介、リンク、経歴を表示する", async () => {
  render(<ProfilePage profile={profile} />);

  expect(screen.getByRole("heading", { level: 1, name: "練習 太郎" })).toBeVisible();
  expect(await screen.findByText("練習用の自己紹介です。")).toBeVisible();
  const github = screen.getByRole("link", { name: "GitHub" });
  expect(github).toHaveAttribute("href", "https://github.com/example");
  expect(github).toHaveAttribute("rel", "noopener noreferrer");
  expect(screen.getByText("練習株式会社").closest("li")).toHaveTextContent("2020-04 〜 現在");
  expect(screen.getByText("見本合同会社").closest("li")).toHaveTextContent("2018-04 〜 2020-03");
});

test("https 以外のリンクは表示しない", () => {
  render(<ProfilePage profile={profile} />);

  expect(screen.queryByRole("link", { name: "古いサイト" })).not.toBeInTheDocument();
});

test("自己紹介がまだなければそう表示する", () => {
  render(<ProfilePage profile={null} />);

  expect(screen.getByText("自己紹介はまだありません")).toBeVisible();
});
