import type { Page } from '@playwright/test';

/** The colours of the first two passes of every drawing. */
export const pencil = [169, 196, 255];
export const ink = [244, 238, 223];

/** Lets the browser show the effect of a scroll. */
export const settle = (page: Page) =>
  page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

/** The colours of a base64 PNG, pixel after pixel: red, green, blue and opacity. Runs in the browser. */
const read = (page: Page, images: string[]) =>
  page.evaluateHandle(
    (images) =>
      Promise.all(
        images.map(async (image) => {
          const picture = new Image();
          picture.src = `data:image/png;base64,${image}`;
          await picture.decode();
          const canvas = new OffscreenCanvas(picture.width, picture.height).getContext('2d')!;
          canvas.drawImage(picture, 0, 0);
          return canvas.getImageData(0, 0, picture.width, picture.height).data;
        }),
      ),
    images,
  );

/** Counts the pixels a visitor would see change between two base64 PNGs, ignoring rendering noise. */
export async function changedPixels(page: Page, before: string, after: string): Promise<number> {
  const pictures = await read(page, [before, after]);
  return pictures.evaluate(([a, b]) => {
    let changed = 0;
    for (let i = 0; i < a.length; i += 4) {
      if ([0, 1, 2].some((channel) => Math.abs(a[i + channel] - b[i + channel]) > 12)) changed++;
    }
    return changed;
  });
}

/** Counts the pixels of a base64 PNG that are close to a colour. */
export async function pixelsOf(page: Page, image: string, colour: number[]): Promise<number> {
  const pictures = await read(page, [image]);
  return pictures.evaluate(([picture], colour) => {
    let count = 0;
    for (let i = 0; i < picture.length; i += 4) {
      if ([0, 1, 2].every((channel) => Math.abs(picture[i + channel] - colour[channel]) < 30)) count++;
    }
    return count;
  }, colour);
}
