import { expect, test, type Locator, type Page } from '@playwright/test';
import { apart } from './apart';
import { changedPixels } from './pixels';
import { drawn } from './drawing';

/** What moves, as a visitor sees it: each loop lives in one link of the Landscape, except the satellite. */
const loops = {
  'the stars twinkle': (page: Page) => page.getByRole('link', { name: 'SC 04 · the stars' }),
  'the lanterns float': (page: Page) => page.getByRole('link', { name: 'SC 03 · the lanterns' }),
  'the fire flickers': (page: Page) => page.getByRole('link', { name: 'me, by the fire' }),
};
const pause = (page: Page) => page.getByRole('button', { name: 'Pause animations' });
const select = (target: Locator, hasTouch: boolean) => (hasTouch ? target.tap() : target.click());
const satellite = (page: Page) => page.getByTestId('satellite');

/** Uneven, so that looking never falls in step with a loop and always sees the same moment. */
const intervals = [70, 110, 170, 230];

const look = async (target: Locator) => (await target.screenshot()).toString('base64');

/** The satellite's place on the page, whatever the scroll position. */
const place = (page: Page) =>
  satellite(page).evaluate((drawing) => {
    const { x, y } = drawing.getBoundingClientRect();
    return `${(x + scrollX).toFixed(1)}, ${(y + scrollY).toFixed(1)}`;
  });

/** Stillness can only be seen by letting time pass: longer than any step of the loops. */
const letTimePass = (page: Page) => page.waitForTimeout(800);

async function expectMoving(page: Page) {
  // The flame has only three shapes: on a busy computer, seeing two of them can take a few looks.
  test.slow();
  // The arrival drawing moves too, and would hide a loop that does not run.
  await drawn(page);
  for (const [loop, find] of Object.entries(loops)) {
    const target = find(page);
    await target.scrollIntoViewIfNeeded();
    const before = await look(target);
    await expect
      .poll(async () => changedPixels(page, before, await look(target)), { message: loop, intervals, timeout: 8_000 })
      .toBeGreaterThan(5);
  }
  const before = await place(page);
  await expect.poll(() => place(page), { message: 'the satellite crosses' }).not.toBe(before);
}

async function expectStill(page: Page) {
  const lookAll = async () => {
    const looks: Record<string, string> = {};
    for (const [loop, find] of Object.entries(loops)) looks[loop] = await look(find(page));
    return looks;
  };
  const before = { looks: await lookAll(), satellite: await place(page) };
  await letTimePass(page);
  expect(await place(page), 'the satellite').toBe(before.satellite);
  for (const [loop, now] of Object.entries(await lookAll())) {
    expect(await changedPixels(page, before.looks[loop], now), `not: ${loop}`).toBe(0);
  }
}

test('stars, lanterns, fire and satellite move on arrival', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await expectMoving(page);
});

for (const [width, height] of [[320, 568], [412, 839], [768, 1024], [960, 600], [1100, 650], [1280, 560], [1280, 720], [1920, 1080], [2560, 700]]) {
  test(`the satellite crosses the whole sky clear of the texts at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    await pause(page).click();
    const texts = [
      ...(await page.getByRole('navigation').getByRole('link').all()),
      page.getByText('A data film by'),
      page.getByRole('heading', { level: 1 }),
      page.getByText(/^Data analyst\. Every/),
    ];
    const boxes = [];
    for (const text of texts) boxes.push({ is: await text.textContent(), ...(await text.boundingBox())! });

    // Plays the whole crossing at once, in steps shorter than the satellite, instead of waiting for it.
    const crossing = await satellite(page).evaluate((drawing) => {
      const [crossing] = drawing.getAnimations();
      const { delay = 0, duration } = crossing.effect!.getTiming();
      return Array.from({ length: 81 }, (_, step) => {
        crossing.currentTime = delay + Number(duration) * (1 + (step / 80) * 0.999);
        const { x, y, width, height } = drawing.getBoundingClientRect();
        return { x, y, width, height };
      });
    });

    const leftmost = Math.min(...crossing.map(({ x, width: w }) => x + w));
    const rightmost = Math.max(...crossing.map(({ x }) => x));
    expect(leftmost, 'enters from outside').toBeLessThanOrEqual(0);
    expect(rightmost, 'leaves completely').toBeGreaterThanOrEqual(width);
    for (const at of crossing) {
      for (const text of boxes) {
        expect(apart(at, text), `clear of ${text.is} at x = ${Math.round(at.x)}`).toBe(true);
      }
    }
  });
}

test.describe('with reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('nothing moves on arrival and the satellite is in the sky', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    await expectStill(page);
    await expect(satellite(page)).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('button', { name: /animations/i })).toBeHidden();
  });
});

test('the button stops all loops and says so', async ({ page, hasTouch }) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);

  await expect(pause(page)).toHaveAttribute('aria-pressed', 'false');
  const unticked = await look(pause(page));
  await select(pause(page), hasTouch);
  await expect(pause(page)).toHaveAttribute('aria-pressed', 'true');
  expect(await changedPixels(page, unticked, await look(pause(page))), 'the tick shows').toBeGreaterThan(20);
  await expectStill(page);
});

test('the button resumes all loops', async ({ page, hasTouch }) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await select(pause(page), hasTouch);
  await expect(pause(page)).toHaveAttribute('aria-pressed', 'true');
  await select(pause(page), hasTouch);
  await expect(pause(page)).toHaveAttribute('aria-pressed', 'false');
  await expectMoving(page);
});

test('the button works from the keyboard', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'me, by the fire' }).focus();
  await page.keyboard.press('Tab');
  await expect(pause(page)).toBeFocused();
  await expect(pause(page)).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Enter');
  await expect(pause(page)).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Space');
  await expect(pause(page)).toHaveAttribute('aria-pressed', 'false');
});

test('the loops wait while the Landscape is off-screen, then go on', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'LinkedIn' }).scrollIntoViewIfNeeded();
  await expect
    .poll(async () => {
      const before = await place(page);
      await letTimePass(page);
      return (await place(page)) === before;
    })
    .toBe(true);

  await page.getByRole('heading', { level: 1 }).scrollIntoViewIfNeeded();
  const before = await place(page);
  await expect.poll(() => place(page)).not.toBe(before);
});

test('asking the device for reduced motion during the visit stops everything', async ({ page }) => {
  await page.goto('/');
  await expect(pause(page)).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(pause(page)).toBeHidden();
  await expectStill(page);
});
