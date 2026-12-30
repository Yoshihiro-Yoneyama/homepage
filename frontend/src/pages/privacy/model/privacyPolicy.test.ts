import { expect, test } from "vitest";
import type { LegalSection } from "@/widgets/legal-document";
import { privacyPolicyOf } from "./privacyPolicy";

function shapeOf(section: LegalSection) {
  return {
    paragraphs: section.paragraphs?.length ?? 0,
    facts: section.facts?.length ?? 0,
    links: section.links?.map((link) => ("email" in link ? "email" : link.href)) ?? [],
  };
}

test("日本語訳は、フランス語の原文と同じ節、項目、リンクを持つ", () => {
  const [french, japanese] = privacyPolicyOf(null);

  expect(japanese?.sections.map(shapeOf)).toEqual(french?.sections.map(shapeOf));
});
