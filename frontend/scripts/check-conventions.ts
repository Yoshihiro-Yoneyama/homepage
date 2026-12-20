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

function commentsIn(file: SourceFile) {
  const ast = parse(file.text, {
    sourceType: "module",
    plugins: file.path.endsWith(".tsx") ? ["typescript", "jsx"] : ["typescript"],
  });
  return (ast.comments ?? []).map((comment) => ({
    line: comment.loc?.start.line ?? 0,
    found: file.text.slice(comment.start ?? 0, comment.end ?? 0).split("\n")[0] ?? "",
  }));
}

const rules: readonly Rule[] = [
  {
    name: "コメントは書きません（意図は名前、型、テストで、理由は README に）",
    appliesTo: () => true,
    find: commentsIn,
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
