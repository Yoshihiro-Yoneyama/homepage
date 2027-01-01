import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { expect, test } from "vitest";
import type { Profile } from "@/entities/profile";
import { ProfilePage } from "./ProfilePage";

const profile: Profile = {
  name: "練習 太郎",
  bio: "練習用の自己紹介です。",
  links: [
    { label: "練習カンファレンス 2026", url: "https://example.com/talk" },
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

test("名前を見出しにし、自己紹介、経歴、登壇を表示する", async () => {
  renderProfile(profile);

  expect(screen.getByRole("heading", { level: 1, name: "練習 太郎" })).toBeVisible();
  expect(await screen.findByText("練習用の自己紹介です。")).toBeVisible();
  const talks = within(screen.getByRole("region", { name: "登壇" }));
  const talk = talks.getByRole("link", { name: "練習カンファレンス 2026" });
  expect(talk).toHaveAttribute("href", "https://example.com/talk");
  expect(talk).toHaveAttribute("rel", "noopener noreferrer");
  const career = within(screen.getByRole("region", { name: "経歴" })).getAllByRole("listitem");
  expect(career.map((entry) => entry.textContent)).toEqual([
    "2020年4月〜現在練習株式会社バックエンドエンジニア",
    "2018年4月〜2020年3月見本合同会社エンジニア保守",
  ]);
});

test("使っている技術を文章で書き、このサイトの構成へ案内する", () => {
  renderProfile(profile);

  const used = within(screen.getByRole("region", { name: "使っている技術" }));
  expect(used.getByText(/^JavaとKotlin、Spring Boot/)).toBeVisible();
  expect(used.getByRole("link", { name: "このサイトの構成" })).toHaveAttribute("href", "/work");
});

test("役割も説明もない経歴は、期間と組織だけを表示する", () => {
  renderProfile({
    ...profile,
    career: [{ start: "2016-04", end: "2018-03", organization: "空欄研究室", role: "", description: "" }],
  });

  const entry = within(screen.getByRole("region", { name: "経歴" })).getByRole("listitem");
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
  expect(screen.queryByRole("region", { name: "経歴" })).not.toBeInTheDocument();
});
