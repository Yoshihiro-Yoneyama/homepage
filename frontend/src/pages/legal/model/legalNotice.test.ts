import { expect, test } from "vitest";
import type { Publisher } from "@/entities/publisher";
import { groupedSirenOf, legalNoticeOf, phoneHrefOf } from "./legalNotice";

const publisher: Publisher = {
  name: "練習 太郎",
  address: "練習用の住所",
  phone: "+33 1 99 00 00 00",
  email: "contact@example.com",
  siren: "123456782",
  vatNumber: "FR00123456782",
  updatedAt: "2026-12-26T00:00:00Z",
};

function valuesOf(source: Publisher) {
  return legalNoticeOf(source).map((version) =>
    version.sections.flatMap((section) => section.facts ?? []).map((fact) => fact.value),
  );
}

test("どの言語でも、同じ順に同じ項目を載せる", () => {
  const [french, japanese] = legalNoticeOf(publisher);

  expect(french?.sections.map((section) => section.facts?.length)).toEqual(
    japanese?.sections.map((section) => section.facts?.length),
  );
  for (const values of valuesOf(publisher)) {
    expect(values).toEqual(
      expect.arrayContaining([
        "練習 太郎 EI",
        "練習用の住所",
        "+33 1 99 00 00 00",
        "contact@example.com",
        "123 456 782",
        "FR00123456782",
      ]),
    );
  }
});

test("TVA 番号がなければ、その行を出さない", () => {
  const withNumber = valuesOf(publisher).map((values) => values.length);
  const withoutNumber = valuesOf({ ...publisher, vatNumber: null }).map((values) => values.length);

  expect(withoutNumber).toEqual(withNumber.map((count) => count - 1));
});

test("SIREN は 3 桁ずつに区切り、電話番号のリンクからは空白を除く", () => {
  expect(groupedSirenOf("123456782")).toBe("123 456 782");
  expect(phoneHrefOf("+33 1 99 00 00 00")).toBe("tel:+33199000000");
});
