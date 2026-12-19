import type { Element, Root, RootContent } from "hast";
import type { HighlighterCore, LanguageInput } from "shiki/core";
import { CODE_THEME_NAME, codeTheme } from "./codeTheme";

const java: LanguageInput = () => import("shiki/langs/java.mjs");
const kotlin: LanguageInput = () => import("shiki/langs/kotlin.mjs");
const typescript: LanguageInput = () => import("shiki/langs/typescript.mjs");
const javascript: LanguageInput = () => import("shiki/langs/javascript.mjs");
const yaml: LanguageInput = () => import("shiki/langs/yaml.mjs");
const shellscript: LanguageInput = () => import("shiki/langs/shellscript.mjs");

const LANGUAGES: ReadonlyMap<string, LanguageInput> = new Map(
  Object.entries({
    java,
    kotlin,
    kt: kotlin,
    typescript,
    ts: typescript,
    tsx: () => import("shiki/langs/tsx.mjs"),
    javascript,
    js: javascript,
    json: () => import("shiki/langs/json.mjs"),
    yaml,
    yml: yaml,
    sql: () => import("shiki/langs/sql.mjs"),
    shellscript,
    shell: shellscript,
    bash: shellscript,
    sh: shellscript,
    xml: () => import("shiki/langs/xml.mjs"),
    html: () => import("shiki/langs/html.mjs"),
    css: () => import("shiki/langs/css.mjs"),
    diff: () => import("shiki/langs/diff.mjs"),
    dockerfile: () => import("shiki/langs/dockerfile.mjs"),
    properties: () => import("shiki/langs/properties.mjs"),
  }),
);

let highlighter: Promise<HighlighterCore> | undefined;

function loadHighlighter(): Promise<HighlighterCore> {
  highlighter ??= Promise.all([import("shiki/core"), import("shiki/engine/javascript")]).then(
    ([{ createHighlighterCore }, { createJavaScriptRegexEngine }]) =>
      createHighlighterCore({ themes: [codeTheme], langs: [], engine: createJavaScriptRegexEngine() }),
  );
  return highlighter;
}

export function rehypeHighlightCode() {
  return async (tree: Root): Promise<void> => {
    const languages = codeLanguages(tree);
    if (languages.size === 0) {
      return;
    }
    const [loaded, { default: rehypeShikiFromHighlighter }] = await Promise.all([
      loadHighlighter(),
      import("@shikijs/rehype/core"),
    ]);
    const missing = [...languages].filter((language) => !loaded.getLoadedLanguages().includes(language));
    await loaded.loadLanguage(...missing.flatMap((language) => LANGUAGES.get(language) ?? []));
    const transform = rehypeShikiFromHighlighter(loaded, {
      theme: CODE_THEME_NAME,
      defaultLanguage: "text",
      fallbackLanguage: "text",
    }) as unknown as (tree: Root) => void;
    transform(tree);
  };
}

function codeLanguages(tree: Root): Set<string> {
  const languages = new Set<string>();
  const visit = (node: Root | RootContent): void => {
    if (node.type === "element" && node.tagName === "code") {
      for (const language of languagesOf(node)) {
        languages.add(language);
      }
    }
    if ("children" in node) {
      node.children.forEach(visit);
    }
  };
  visit(tree);
  return languages;
}

function languagesOf(code: Element): string[] {
  const classNames = code.properties.className;
  if (!Array.isArray(classNames)) {
    return [];
  }
  return classNames.flatMap((className) =>
    typeof className === "string" && className.startsWith("language-") ? [className.slice("language-".length)] : [],
  );
}
