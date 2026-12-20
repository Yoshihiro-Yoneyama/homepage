import { expect, test } from "vitest";
import { boxCentre, boxPlacement, percentOf, pointPlacement } from "./drawing";

const size = { width: 1200, height: 760 };

test("図面の座標を、図面の幅と高さに対する % に直す", () => {
  expect(percentOf({ x: 300, y: 190 }, size)).toEqual({ x: 25, y: 25 });
});

test("図面の端の点は 0% と 100% になる", () => {
  expect(pointPlacement({ x: 0, y: 0 }, size)).toEqual({ left: "0%", top: "0%" });
  expect(pointPlacement({ x: 1200, y: 760 }, size)).toEqual({ left: "100%", top: "100%" });
});

test("図面全体の箱は、図面いっぱいに置かれ、中心は真ん中になる", () => {
  const whole = { left: 0, top: 0, width: 1200, height: 760 };

  expect(boxPlacement(whole, size)).toEqual({ left: "0%", top: "0%", width: "100%", height: "100%" });
  expect(boxCentre(whole, size)).toBe("50% 50%");
});

test("箱の位置と大きさを、それぞれ図面の幅と高さに対する % で表す", () => {
  const box = { left: 120, top: 76, width: 600, height: 380 };

  expect(boxPlacement(box, size)).toEqual({ left: "10%", top: "10%", width: "50%", height: "50%" });
  expect(boxCentre(box, size)).toBe("35% 35%");
});
