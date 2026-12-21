export type DrawingSize = { readonly width: number; readonly height: number };

export type DrawingPoint = { readonly x: number; readonly y: number };

export type DrawingBox = {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
};

export function percentOf(point: DrawingPoint, size: DrawingSize): DrawingPoint {
  return { x: (point.x / size.width) * 100, y: (point.y / size.height) * 100 };
}

export function pointPlacement(point: DrawingPoint, size: DrawingSize) {
  const { x, y } = percentOf(point, size);
  return { left: `${x}%`, top: `${y}%` };
}

export function boxPlacement(box: DrawingBox, size: DrawingSize) {
  const corner = percentOf({ x: box.left, y: box.top }, size);
  const extent = percentOf({ x: box.width, y: box.height }, size);
  return { left: `${corner.x}%`, top: `${corner.y}%`, width: `${extent.x}%`, height: `${extent.y}%` };
}

export function boxCentre(box: DrawingBox, size: DrawingSize): string {
  const { x, y } = percentOf({ x: box.left + box.width / 2, y: box.top + box.height / 2 }, size);
  return `${x}% ${y}%`;
}
