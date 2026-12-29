import { expect, test, type Page } from '@playwright/test';
import { drawn } from './drawing';

/** What shows how far each layer of land has shifted: the house stands on the hills, the Character on the foreground. */
const layers = {
  mountains: (page: Page) => page.getByTestId('mountains'),
  hills: (page: Page) => page.getByTestId('hills'),
  house: (page: Page) => page.getByRole('link', { name: 'SC 05 · the house' }),
  lake: (page: Page) => page.getByRole('link', { name: 'SC 01 · the lake' }),
  foreground: (page: Page) => page.getByTestId('foreground'),
  character: (page: Page) => page.getByRole('link', { name: 'me, by the fire' }),
};
type Layer = keyof typeof layers;

/** Top and bottom of each layer on the page, whatever the scroll position. */
async function places(page: Page) {
  const places = {} as Record<Layer, { top: number; bottom: number }>;
  for (const [layer, find] of Object.entries(layers)) {
    places[layer as Layer] = await find(page).evaluate((drawing) => {
      const { top, bottom } = drawing.getBoundingClientRect();
      return { top: top + scrollY, bottom: bottom + scrollY };
    });
  }
  return places;
}

const scroll = (page: Page, top: number) =>
  page.evaluate((top) => {
    scrollTo(0, top);
    return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  }, top);

/** How far each layer has shifted on the page after scrolling. */
async function shifts(page: Page, top: number) {
  await scroll(page, 0);
  const before = await places(page);
  await scroll(page, top);
  const after = await places(page);
  return (layer: Layer) => after[layer].top - before[layer].top;
}

async function arrive(page: Page) {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
}

test('mountains, hills and foreground shift at different speeds, with what stands on them', async ({ page }) => {
  await arrive(page);
  await drawn(page);
  const start = await places(page);
  const shift = await shifts(page, 400);
  expect(shift('foreground')).toBeCloseTo(0, 0);
  expect(shift('character')).toBeCloseTo(0, 0);
  expect(shift('hills')).toBeGreaterThan(4);
  expect(shift('house')).toBeCloseTo(shift('hills'), 0);
  expect(shift('lake')).toBeCloseTo(shift('hills'), 0);
  expect(shift('mountains')).toBeGreaterThan(shift('hills') + 40);
  expect(shift('mountains'), 'without sinking out of sight').toBeLessThan(120);

  await scroll(page, 0);
  expect((await places(page)).mountains.top, 'back in place').toBeCloseTo(start.mountains.top, 0);
});

for (const [width, height] of [[412, 839], [768, 1024], [1280, 720], [1920, 1080]]) {
  test(`the layers open no gap at ${width}×${height}, even after a resize`, async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 700 });
    await arrive(page);
    await page.setViewportSize({ width, height });
    await scroll(page, 0);
    const start = await places(page);
    const opening = (await page.getByRole('banner').boundingBox())!;
    for (const part of [0.25, 0.5, 0.75, 1]) {
      await scroll(page, opening.height * part);
      const now = await places(page);
      // Each layer still reaches behind the next one, and the last one the bottom of the opening.
      for (const layer of ['mountains', 'hills', 'foreground'] as const) {
        expect(now[layer].bottom, layer).toBeGreaterThanOrEqual(opening.height);
        expect(now[layer].top, layer).toBeGreaterThanOrEqual(start[layer].top - 1);
      }
    }
  });
}

test.describe('with reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('the layers do not shift', async ({ page }) => {
    await arrive(page);
    const shift = await shifts(page, 400);
    for (const layer of Object.keys(layers) as Layer[]) expect(shift(layer), layer).toBeCloseTo(0, 0);
  });
});

test('asking for reduced motion while scrolled puts the layers back', async ({ page }) => {
  await arrive(page);
  await scroll(page, 0);
  const before = await places(page);
  await scroll(page, 400);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(async () => Math.abs((await places(page)).mountains.top - before.mountains.top)).toBeLessThan(1);
});
