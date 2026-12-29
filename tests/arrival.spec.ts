import { expect, test, type Locator, type Page } from '@playwright/test';
import { drawn, holdDrawing, seekDrawing } from './drawing';
import { changedPixels, pixelsOf } from './pixels';

const pencil = [169, 196, 255];
const ink = [244, 238, 223];
const roof = [162, 75, 59];

const house = (page: Page) => page.getByRole('link', { name: 'SC 05 · the house' });
/** The one Piece where nothing moves once it is drawn. */
const field = (page: Page) => page.getByRole('link', { name: 'SC 02 · the field' });
const look = async (target: Locator, mask: Locator[] = []) =>
  (await target.screenshot({ mask })).toString('base64');

/** The house and its annotation at one moment of the drawing. */
async function houseAt(page: Page, moment: number) {
  await seekDrawing(page, moment);
  const annotation = house(page).getByText(/the house$/).first();
  await annotation.scrollIntoViewIfNeeded();
  const drawing = await look(house(page), [annotation]);
  return {
    pencil: await pixelsOf(page, drawing, pencil),
    ink: await pixelsOf(page, drawing, ink),
    roof: await pixelsOf(page, drawing, roof),
    annotation: await pixelsOf(page, await look(annotation), pencil),
  };
}

test('the Landscape is drawn in blue pencil, then ink, then colour, and annotated last', async ({ page }) => {
  await holdDrawing(page, 0);
  const blank = await houseAt(page, 0);
  expect(blank).toMatchObject({ pencil: 0, ink: 0, roof: 0, annotation: 0 });

  const pencilled = await houseAt(page, 1150);
  expect(pencilled.pencil).toBeGreaterThan(100);
  expect(pencilled).toMatchObject({ ink: 0, roof: 0, annotation: 0 });

  const inked = await houseAt(page, 1750);
  expect(inked.ink).toBeGreaterThan(100);
  expect(inked).toMatchObject({ pencil: 0, roof: 0, annotation: 0 });

  const coloured = await houseAt(page, 2450);
  expect(coloured.roof).toBeGreaterThan(500);
  expect(coloured.annotation).toBe(0);

  const annotated = await houseAt(page, 3100);
  expect(annotated.roof).toBeGreaterThan(500);
  expect(annotated.annotation).toBeGreaterThan(50);
});

test('the drawing ends within three seconds', async ({ page }) => {
  await holdDrawing(page, 0);
  const end = await page.evaluate(() =>
    Math.max(
      ...document
        .getAnimations()
        .map((a) => Number(a.effect!.getComputedTiming().endTime))
        .filter(Number.isFinite),
    ),
  );
  expect(end).toBeGreaterThanOrEqual(2000);
  expect(end).toBeLessThanOrEqual(3000);
});

test('the name, the sentence and the menu do not wait for the drawing', async ({ page }) => {
  await holdDrawing(page, 0);
  const texts = [
    page.getByRole('heading', { level: 1 }),
    page.getByText(/^Data analyst\. Every/),
    ...(await page.getByRole('navigation', { name: 'Main' }).getByRole('link').all()),
  ];
  for (const text of texts) {
    await expect(text).toBeInViewport({ ratio: 1 });
    expect(await pixelsOf(page, await look(text), ink), (await text.textContent())!).toBeGreaterThan(20);
  }
});

test('the page scrolls and the Pieces answer during the drawing', async ({ page, hasTouch }) => {
  await holdDrawing(page, 500);
  await page.evaluate(() => scrollTo(0, 200));
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(200);
  await (hasTouch ? house(page).tap() : house(page).click());
  await expect(page.getByRole('article', { name: 'A home for everything I watch and read' })).toBeInViewport({
    ratio: 0.99,
  });
});

test('the address of a Scene goes there without waiting for the drawing', async ({ page }) => {
  await page.goto('/#sc-03', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('article', { name: 'Finding the right tag for every question' })).toBeInViewport({
    ratio: 0.99,
    timeout: 1_500,
  });
});

test('pausing completes the drawing, and resuming does not start it again', async ({ page, hasTouch }) => {
  await holdDrawing(page, 500);
  const pause = page.getByRole('button', { name: 'Pause animations' });
  const annotation = house(page).getByText(/the house$/).first();
  for (const pressed of ['true', 'false']) {
    await (hasTouch ? pause.tap() : pause.click());
    await expect(pause).toHaveAttribute('aria-pressed', pressed);
    expect(await pixelsOf(page, await look(house(page)), roof)).toBeGreaterThan(500);
    expect(await pixelsOf(page, await look(annotation), pencil)).toBeGreaterThan(50);
  }
});

test('the drawing leaves nothing behind once it ends', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await drawn(page);
  const ended = await look(field(page));
  // Pausing shows the finished Landscape, without the drawing.
  await page.getByRole('button', { name: 'Pause animations' }).click();
  expect(await changedPixels(page, ended, await look(field(page)))).toBe(0);
});

test('the drawing does not start again when the device accepts motion again', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Pause animations' })).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.getByRole('button', { name: 'Pause animations' })).toBeHidden();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(page.getByRole('button', { name: 'Pause animations' })).toBeVisible();
  expect(await pixelsOf(page, await look(house(page)), roof)).toBeGreaterThan(500);
});

/** Everything is there as soon as the page is. */
async function expectFinished(page: Page) {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const count = await page.evaluate(() => document.getAnimations().length);
  expect(count, 'nothing is being drawn').toBe(0);
  expect(await pixelsOf(page, await look(house(page)), roof)).toBeGreaterThan(500);
}

test.describe('with reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  test('the Landscape is finished on arrival', async ({ page }) => expectFinished(page));
});

test.describe('with scripts blocked', () => {
  test.use({ javaScriptEnabled: false });
  test('the Landscape is finished on arrival', async ({ page }) => expectFinished(page));
});
