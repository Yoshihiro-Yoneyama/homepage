import { expect, test } from "vitest";
import { librarySearchOf, rememberLibrary } from "./libraryReturn";

test("書庫から開いた記事は、開いたときの棚とタグを覚えている", () => {
  expect(librarySearchOf(rememberLibrary("?tag=java&shelf=2"))).toBe("?tag=java&shelf=2");
});

test.each([null, undefined, "text", {}, { librarySearch: 2 }])(
  "書庫から開いていなければ（%o）、何も付けない",
  (state) => {
    expect(librarySearchOf(state)).toBe("");
  },
);
