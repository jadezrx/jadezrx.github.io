import { expect, type Page } from '@playwright/test';

/** Moves what is being drawn, the Landscape or a title, to one moment, in milliseconds, and holds it there. Answers how many strokes it holds. */
export const seekDrawing = (page: Page, moment: number) =>
  page.evaluate((moment) => {
    // The loops never end: what does end is the drawing.
    const strokes = document.getAnimations().filter((a) => Number.isFinite(a.effect!.getComputedTiming().endTime));
    for (const stroke of strokes) {
      stroke.pause();
      stroke.currentTime = moment;
    }
    return strokes.length;
  }, moment);

/** Opens the page with its arrival drawing held at one moment, so that it can be looked at on any computer. */
export async function holdDrawing(page: Page, moment: number) {
  await expect(async () => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    expect(await seekDrawing(page, moment), 'the drawing is caught before its end').toBeGreaterThan(50);
  }).toPass();
  await page.evaluate(() => document.fonts.ready);
}

/** Completes what is being drawn, without waiting for it. */
export const finish = (page: Page) =>
  page.evaluate(() => {
    for (const a of document.getAnimations()) {
      if (Number.isFinite(a.effect!.getComputedTiming().endTime)) a.finish();
    }
  });

/** Waits until nothing is being drawn. */
export const drawn = (page: Page) =>
  page.waitForFunction(() =>
    document.getAnimations().every((a) => !Number.isFinite(a.effect!.getComputedTiming().endTime)),
  );
