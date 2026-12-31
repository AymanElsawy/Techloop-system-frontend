/** Crop rectangle as fractions (0..1) of the image. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export type Handle = 'move' | 'nw' | 'ne' | 'sw' | 'se';

export const FULL: Rect = { x: 0, y: 0, w: 1, h: 1 };
const MIN = 0.1;
const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);

/** The rectangle after dragging `handle` by (dx, dy) from `start`; stays inside the image. */
export function dragRect(start: Rect, handle: Handle, dx: number, dy: number): Rect {
  if (handle === 'move') {
    return { ...start, x: clamp(start.x + dx, 0, 1 - start.w), y: clamp(start.y + dy, 0, 1 - start.h) };
  }
  let { x, y, w, h } = start;
  if (handle.endsWith('w')) {
    x = clamp(start.x + dx, 0, start.x + start.w - MIN);
    w = start.x + start.w - x;
  } else {
    w = clamp(start.w + dx, MIN, 1 - start.x);
  }
  if (handle.startsWith('n')) {
    y = clamp(start.y + dy, 0, start.y + start.h - MIN);
    h = start.y + start.h - y;
  } else {
    h = clamp(start.h + dy, MIN, 1 - start.y);
  }
  return { x, y, w, h };
}

/** Source pixels to cut and output size (longest side capped at `maxSide`). */
export function cropPixels(rect: Rect, width: number, height: number, maxSide: number) {
  const sw = Math.round(rect.w * width);
  const sh = Math.round(rect.h * height);
  const scale = Math.min(1, maxSide / Math.max(sw, sh));
  return {
    sx: Math.round(rect.x * width),
    sy: Math.round(rect.y * height),
    sw,
    sh,
    dw: Math.round(sw * scale),
    dh: Math.round(sh * scale),
  };
}
