export type Point = { readonly x: number; readonly y: number };

export type Zoom = { readonly level: number; readonly scroll: Point };

export type Viewport = { readonly scroll: Point; readonly width: number; readonly height: number };

const wholeLevel = 1;
const closeUpLevel = 3;
const maxLevel = 5;

export const wholeFigure: Zoom = { level: wholeLevel, scroll: { x: 0, y: 0 } };

export function isWhole(level: number): boolean {
  return level === wholeLevel;
}

export function centreOf(viewport: Viewport): Point {
  return { x: viewport.width / 2, y: viewport.height / 2 };
}

export function zoomedIn(from: number, viewport: Viewport): Zoom {
  return zoomedTo(Math.min(from + 1, maxLevel), from, viewport, centreOf(viewport));
}

export function zoomedOut(from: number, viewport: Viewport): Zoom {
  return zoomedTo(Math.max(from - 1, wholeLevel), from, viewport, centreOf(viewport));
}

export function toggledAt(point: Point, from: number, viewport: Viewport): Zoom {
  return isWhole(from) ? zoomedTo(closeUpLevel, from, viewport, point) : wholeFigure;
}

function zoomedTo(level: number, from: number, viewport: Viewport, point: Point): Zoom {
  const scale = level / from;
  return {
    level,
    scroll: {
      x: Math.max((viewport.scroll.x + point.x) * scale - viewport.width / 2, 0),
      y: Math.max((viewport.scroll.y + point.y) * scale - viewport.height / 2, 0),
    },
  };
}
