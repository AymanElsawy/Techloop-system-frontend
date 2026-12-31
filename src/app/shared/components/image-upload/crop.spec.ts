import { FULL, cropPixels, dragRect } from './crop';

describe('crop', () => {
  it('keeps the rectangle inside the image', () => {
    expect(dragRect(FULL, 'move', 0.5, -0.5)).toEqual(FULL);
    expect(dragRect(FULL, 'se', -2, -2)).toEqual({ x: 0, y: 0, w: 0.1, h: 0.1 });
    expect(dragRect(FULL, 'nw', 0.25, 0.5)).toEqual({ x: 0.25, y: 0.5, w: 0.75, h: 0.5 });
  });

  it('caps the output size', () => {
    expect(cropPixels({ x: 0.5, y: 0, w: 0.5, h: 1 }, 4000, 3000, 1500)).toEqual({
      sx: 2000, sy: 0, sw: 2000, sh: 3000, dw: 1000, dh: 1500,
    });
  });
});
