import { expect, test } from "vitest";
import { pullDistance, spineHeights, tierHeight, titleMargin, titleSize } from "./shelfSize";
import { longestTitle } from "./spine";

test("いちばん高い本を引き出しても、上の棚板に重ならない", () => {
  expect(spineHeights.tall + pullDistance).toBeLessThanOrEqual(tierHeight);
});

test("いちばん低い本にも、いちばん長い題名と省略記号が入る", () => {
  const ellipsis = 1;

  expect((longestTitle + ellipsis) * titleSize + 2 * titleMargin).toBeLessThanOrEqual(spineHeights.short);
});
