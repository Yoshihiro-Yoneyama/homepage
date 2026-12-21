import { globSync, readFileSync } from "node:fs";
import { parse } from "@babel/parser";

export type SourceFile = { readonly path: string; readonly text: string };

export type Violation = { readonly rule: string; readonly path: string; readonly line: number; readonly found: string };

type Rule = {
  readonly name: string;
  readonly appliesTo: (path: string) => boolean;
  readonly find: (file: SourceFile) => readonly Omit<Violation, "rule" | "path">[];
};

const generatedFiles = new Set(["src/shared/api/schema.d.ts"]);

function parsed(file: SourceFile) {
  return parse(file.text, {
    sourceType: "module",
    plugins: file.path.endsWith(".tsx") ? ["typescript", "jsx"] : ["typescript"],
  });
}

function commentsIn(file: SourceFile) {
  return (parsed(file).comments ?? []).map((comment) => ({
    line: comment.loc?.start.line ?? 0,
    found: file.text.slice(comment.start ?? 0, comment.end ?? 0).split("\n")[0] ?? "",
  }));
}

type TextInCode = { readonly line: number; readonly text: string };

function textsIn(node: unknown): readonly TextInCode[] {
  if (Array.isArray(node)) {
    return node.flatMap(textsIn);
  }
  if (typeof node !== "object" || node === null) {
    return [];
  }
  const { type, loc, value } = node as { type?: unknown; loc?: { start: { line: number } }; value?: unknown };
  const line = loc?.start.line ?? 0;
  if (type === "StringLiteral" && typeof value === "string") {
    return [{ line, text: value }];
  }
  if (type === "TemplateElement" && typeof value === "object" && value !== null && "raw" in value) {
    return [{ line, text: String(value.raw) }];
  }
  return Object.entries(node).flatMap(([key, child]) => (key === "loc" ? [] : textsIn(child)));
}

const colourValue = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i;

function coloursIn(file: SourceFile) {
  return textsIn(parsed(file).program).flatMap(({ line, text }) => {
    const found = colourValue.exec(text);
    return found === null ? [] : [{ line, found: found[0] }];
  });
}

const rules: readonly Rule[] = [
  {
    name: "コメントは書きません（意図は名前、型、テストで、理由は README に）",
    appliesTo: () => true,
    find: commentsIn,
  },
  {
    name: "色の値は shared/theme のトークンにまとめます",
    appliesTo: (path) => path.endsWith(".css.ts") && !path.startsWith("src/shared/theme/"),
    find: coloursIn,
  },
];

export function findViolations(files: readonly SourceFile[]): readonly Violation[] {
  return files
    .filter((file) => !generatedFiles.has(file.path))
    .flatMap((file) =>
      rules
        .filter((rule) => rule.appliesTo(file.path))
        .flatMap((rule) => rule.find(file).map((finding) => ({ rule: rule.name, path: file.path, ...finding }))),
    );
}

function sourceFiles(): readonly SourceFile[] {
  return globSync("src/**/*.{ts,tsx}").map((path) => ({ path, text: readFileSync(path, "utf8") }));
}

if (import.meta.main) {
  const violations = findViolations(sourceFiles());
  for (const violation of violations) {
    console.error(`${violation.path}:${violation.line} ${violation.rule}\n  ${violation.found}`);
  }
  if (violations.length > 0) {
    console.error(`\n${violations.length} 件、frontend/README.md の「コードの書き方」に合いません`);
    process.exit(1);
  }
  console.log("コードの書き方の決まりに合っています");
}
