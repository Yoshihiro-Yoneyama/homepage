import { expect, test } from "vitest";
import { formatDateTime } from "./date";

test.each([
  ["Europe/Paris", "2026-12-28 21:05"],
  ["Asia/Tokyo", "2026-12-29 05:05"],
])("日時を、%s の時刻で分まで表示する", (timeZone, expected) => {
  expect(formatDateTime("2026-12-28T20:05:30Z", timeZone)).toBe(expected);
});
