interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Whether two areas of the page do not overlap. */
export const apart = (a: Box, b: Box) =>
  a.x >= b.x + b.width || b.x >= a.x + a.width || a.y >= b.y + b.height || b.y >= a.y + a.height;
