import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, test } from "vitest";
import { EmailReveal } from "./EmailReveal";

const email = "author@example.com";

test("押すまでは、メールアドレスを画面のどこにも置かない", () => {
  const { container } = render(<EmailReveal email={email} label="メールアドレスを表示" />);

  expect(screen.getByRole("button", { name: "メールアドレスを表示" })).toBeVisible();
  expect(container.innerHTML).not.toContain("author");
  expect(container.innerHTML).not.toContain("example.com");
});

test("押すと、メールを送るリンクに替わり、フォーカスもリンクに移る", async () => {
  render(<EmailReveal email={email} label="メールアドレスを表示" />);

  await userEvent.click(screen.getByRole("button", { name: "メールアドレスを表示" }));

  const link = screen.getByRole("link", { name: email });
  expect(link).toHaveAttribute("href", `mailto:${email}`);
  expect(link).toHaveFocus();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

test("出したあとに描き直されても、フォーカスを取り直さない", async () => {
  const { rerender } = render(<EmailReveal email={email} label="メールアドレスを表示" />);
  await userEvent.click(screen.getByRole("button", { name: "メールアドレスを表示" }));
  screen.getByRole("link", { name: email }).blur();

  rerender(<EmailReveal email={email} label="メールアドレスを表示" />);

  expect(screen.getByRole("link", { name: email })).not.toHaveFocus();
});
