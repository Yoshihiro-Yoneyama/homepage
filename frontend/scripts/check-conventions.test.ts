import { expect, test } from "vitest";
import { findViolations } from "./check-conventions.ts";

test("行のコメント、ブロックのコメント、JSX の中のコメントを、ファイルと行で見つける", () => {
  const violations = findViolations([
    { path: "src/a.ts", text: "const a = 1; // 理由\n/* まとめて\n説明 */\nexport { a };\n" },
    { path: "src/b.tsx", text: "export const B = () => (\n  <div>\n    {/* 見出し */}\n  </div>\n);\n" },
  ]);

  expect(violations.map(({ path, line, found }) => [path, line, found])).toEqual([
    ["src/a.ts", 1, "// 理由"],
    ["src/a.ts", 2, "/* まとめて"],
    ["src/b.tsx", 3, "/* 見出し */"],
  ]);
});

test("文字列、テンプレート、正規表現、JSX の文字の中の // や /* はコメントとして数えない", () => {
  const violations = findViolations([
    {
      path: "src/c.tsx",
      text: [
        'const url = "https://example.com/*";',
        `const path = \`//\${url}\`;`,
        "const slashes = /\\/\\//;",
        "export const C = () => <a href={url}>http://example.com // {path}</a>;",
        "export { slashes };",
      ].join("\n"),
    },
  ]);

  expect(violations).toEqual([]);
});

test("生成した API の型のファイルは調べない", () => {
  expect(findViolations([{ path: "src/shared/api/schema.d.ts", text: "/** 生成した説明 */\nexport {};\n" }])).toEqual(
    [],
  );
});
