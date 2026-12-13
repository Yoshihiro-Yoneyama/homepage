import { expect, test } from "vitest";
import { saveFailureOf, saveHeaderOf, sectionErrorOf } from "./profileForm";

const problem = (code: string, errors?: { field: string; message: string }[]) => ({
  title: code,
  status: 400,
  code,
  ...(errors === undefined ? {} : { errors }),
});

test("まだ保存していなければ If-None-Match: *、保存したことがあれば If-Match でバージョンを付ける", () => {
  expect(saveHeaderOf(undefined)).toEqual({ "If-None-Match": "*" });
  expect(saveHeaderOf(3)).toEqual({ "If-Match": '"3"' });
});

test("ほかの画面で変更されていたら、競合として知らせる", () => {
  const failure = saveFailureOf(problem("VERSION_CONFLICT"));

  expect(failure.conflict).toBe(true);
  expect(failure.message).toBe("ほかの画面で変更されました。読み込み直してから、もう一度保存してください。");
  expect(failure.invalidSections).toEqual([]);
});

test("入力のエラーは、項目の名前から欄ごとにまとめる", () => {
  const failure = saveFailureOf(
    problem("VALIDATION_FAILED", [
      { field: "links[0].url", message: "invalid" },
      { field: "name", message: "invalid" },
      { field: "unknown", message: "invalid" },
    ]),
  );

  expect(failure.conflict).toBe(false);
  expect(failure.invalidSections).toEqual(["links", "name"]);
  expect(sectionErrorOf(failure, "links")).toBe("この項目を確かめてください");
  expect(sectionErrorOf(failure, "bio")).toBeUndefined();
});

test("Problem Details でない失敗は、時間をおいて試すよう知らせる", () => {
  const failure = saveFailureOf(new TypeError("Failed to fetch"));

  expect(failure).toEqual({
    message: "保存できませんでした。時間をおいて、もう一度試してください。",
    conflict: false,
    invalidSections: [],
  });
});

test("失敗していなければ、欄のエラーはない", () => {
  expect(sectionErrorOf(undefined, "name")).toBeUndefined();
});
