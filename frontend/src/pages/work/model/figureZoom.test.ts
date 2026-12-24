import { expect, test } from "vitest";
import { toggledAt, wholeFigure, zoomedIn, zoomedOut } from "./figureZoom";

const viewport = { scroll: { x: 0, y: 0 }, width: 400, height: 600 };

test("全体が見えているときに押すと、押した所が画面の真ん中に来るように 3 倍にする", () => {
  expect(toggledAt({ x: 300, y: 400 }, 1, viewport)).toEqual({ level: 3, scroll: { x: 700, y: 900 } });
});

test("端の近くを押しても、図の外までは動かさない", () => {
  expect(toggledAt({ x: 10, y: 20 }, 1, viewport)).toEqual({ level: 3, scroll: { x: 0, y: 0 } });
});

test("拡大しているときに押すと、どこを押しても全体に戻す", () => {
  expect(toggledAt({ x: 300, y: 400 }, 3, { ...viewport, scroll: { x: 700, y: 900 } })).toEqual(wholeFigure);
});

test("＋ と − は、今見えている真ん中を動かさずに 1 段ずつ変える", () => {
  const zoomed = zoomedIn(2, { ...viewport, scroll: { x: 200, y: 300 } });

  expect(zoomed).toEqual({ level: 3, scroll: { x: 400, y: 600 } });
  expect(zoomedOut(3, { ...viewport, scroll: zoomed.scroll })).toEqual({ level: 2, scroll: { x: 200, y: 300 } });
});

test("5 倍より大きくも、全体より小さくもしない", () => {
  expect(zoomedIn(5, viewport).level).toBe(5);
  expect(zoomedOut(1, viewport)).toEqual(wholeFigure);
});
