import { expect, test } from "vitest";
import { careerMonthLabel } from "./careerMonth";

test.each([
  ["2025-08", "2025年8月"],
  ["2021-11", "2021年11月"],
])("経歴の月 %s は、%s と書く", (yearMonth, label) => {
  expect(careerMonthLabel(yearMonth)).toBe(label);
});
