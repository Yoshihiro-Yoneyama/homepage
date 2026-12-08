import type { ThemeRegistration } from "shiki/core";

export const CODE_THEME_NAME = "homepage-navy";

export const codeTheme: ThemeRegistration = {
  name: CODE_THEME_NAME,
  type: "dark",
  colors: {
    "editor.background": "#1b1c4a",
    "editor.foreground": "#fafafa",
  },
  tokenColors: [
    {
      scope: ["comment", "punctuation.definition.comment"],
      settings: { foreground: "#a3a4cf", fontStyle: "italic" },
    },
    {
      scope: ["keyword", "storage", "keyword.operator.new", "keyword.operator.expression"],
      settings: { foreground: "#fec93b" },
    },
    {
      scope: ["keyword.operator"],
      settings: { foreground: "#fafafa" },
    },
    {
      scope: ["string", "constant.character.escape"],
      settings: { foreground: "#9ddfd3" },
    },
    {
      scope: [
        "entity.name.type",
        "entity.name.class",
        "entity.other.inherited-class",
        "support.class",
        "support.type",
        "storage.type.java",
        "storage.type.generic.java",
        "storage.type.object.array.java",
      ],
      settings: { foreground: "#ffffff", fontStyle: "bold" },
    },
    {
      scope: [
        "constant.numeric",
        "constant.language",
        "variable.language",
        "storage.type.annotation",
        "punctuation.definition.annotation",
      ],
      settings: { foreground: "#c9b8ff" },
    },
  ],
};
