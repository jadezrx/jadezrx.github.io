import { expect, test, type Locator, type Page } from '@playwright/test';
import { changedPixels, settle } from './pixels';

const pieces = [
  /^SC 01 · the lake/,
  /^SC 02 · the field/,
  /^SC 03 · the lanterns/,
  /^SC 04 · the stars/,
  /^SC 05 · the house/,
];
const labels = ['the lake', 'the field', 'the lanterns', 'the stars', 'the house'];
const realShot = /^See the real shot/;

/** Every stop of the page, in reading order. */
const journey = [
  'Skip to main content',
  /^JZ/,
  'Projects',
  'About',
  ...pieces,
  /^me, by the fire/,
  'Pause animations',
  ...labels,
  realShot,
  realShot,
  realShot,
  /^Live demo/,
  /^Code/,
  realShot,
  /^Code/,
  realShot,
  'LinkedIn',
  'GitHub',
];

const focused = (page: Page) => page.locator(':focus');

type Area = { x: number; y: number; width: number; height: number };

/** The part of the screen around an element, outline included. */
async function around(page: Page, element: Locator): Promise<Area> {
  const box = (await element.boundingBox())!;
  const screen = page.viewportSize()!;
  const x = Math.max(0, box.x - 10);
  const y = Math.max(0, box.y - 10);
  return {
    x,
    y,
    width: Math.min(screen.width, box.x + box.width + 10) - x,
    height: Math.min(screen.height, box.y + box.height + 10) - y,
  };
}

async function screenshot(page: Page, clip: Area) {
  await settle(page);
  return (await page.screenshot({ clip, scale: 'css' })).toString('base64');
}

/** Tells whether a visitor sees that the element has the focus, and leaves the focus there. */
async function expectFocusShown(page: Page, stop: Locator, name: string) {
  const area = await around(page, stop);
  const shown = await screenshot(page, area);
  // Hides the focus without moving it: the next Tab starts from the same place.
  const element = (await stop.elementHandle())!;
  await element.evaluate((node) => (node as HTMLElement).blur());
  const hidden = await screenshot(page, area);
  expect(await changedPixels(page, hidden, shown), `focus of ${name}`).toBeGreaterThan(100);
  await element.evaluate((node) => (node as HTMLElement).focus({ preventScroll: true }));
}

async function travel(page: Page, stops: (string | RegExp)[]) {
  await page.getByRole('link', { name: 'Skip to main content' }).focus();
  for (const [index, name] of stops.entries()) {
    if (index > 0) await page.keyboard.press('Tab');
    const stop = focused(page);
    await expect(stop, `stop ${index + 1}`).toHaveAccessibleName(name);
    // On a phone, the invisible target of the lanterns goes slightly past the edge.
    await expect(stop).toBeInViewport({ ratio: 0.95 });
    await expectFocusShown(page, stop, `stop ${index + 1}`);
  }
}

test('the whole page can be travelled with Tab, and the focus always shows', async ({ page }) => {
  test.slow();
  await page.goto('/');
  // Still, so that only the focus changes between two pictures.
  await page.getByRole('button', { name: 'Pause animations' }).press('Enter');
  await travel(page, journey);
});

test.describe('with reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('the whole page can be travelled with Tab, and the focus always shows', async ({ page }) => {
    test.slow();
    await page.goto('/');
    await travel(page, journey.filter((name) => name !== 'Pause animations'));
  });

  test('the focus always shows inside a Real Shot', async ({ page, isMobile }) => {
    await page.goto('/');
    await page.getByRole('button', { name: realShot }).first().press('Enter');
    await expect(focused(page)).toHaveAccessibleName('Close');
    let stops = 0;
    // Tab ends outside the page, or starts again.
    while ((await page.locator('dialog :focus').count()) && stops < 8) {
      await expectFocusShown(page, focused(page), `stop ${++stops}`);
      await page.keyboard.press('Tab');
      if (await page.getByRole('button', { name: 'Close' }).evaluate((node) => node === document.activeElement)) break;
    }
    // Close, Previous and Next image, then Zoom on a phone or the account on a computer.
    expect(stops).toBeGreaterThanOrEqual(4);

    if (!isMobile) return;
    await page.getByRole('button', { name: 'Zoom' }).press('Enter');
    await page.getByRole('region', { name: 'Zoomed image' }).focus();
    await expectFocusShown(page, focused(page), 'the zoomed image');
  });
});

test('a visitor goes from a Piece to its results and back without a pointer', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: pieces[2] }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('article', { name: 'Finding the right tag' })).toBeInViewport({ ratio: 0.99 });

  await page.keyboard.press('Tab');
  await expect(focused(page)).toHaveAccessibleName(realShot);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(focused(page)).toHaveAccessibleName(/^See the real shot.*Finding the right tag/);

  await page.keyboard.press('Tab');
  await expect(focused(page)).toHaveAccessibleName(/^Live demo/);
});

test('moving on right after closing a Real Shot is not undone', async ({ page }) => {
  await page.goto('/');
  const scene = page.getByRole('article', { name: 'Finding the right tag' });
  const opener = scene.getByRole('button', { name: realShot });
  const demo = await scene.getByRole('link', { name: /^Live demo/ }).elementHandle();
  // Safari does not focus a clicked button: this click does not either.
  await opener.evaluate((button: HTMLElement) => button.click());
  const returned = await page.getByRole('dialog').evaluate(async (dialog: HTMLDialogElement, link) => {
    const closed = new Promise((resolve) => dialog.addEventListener('close', () => setTimeout(resolve), { once: true }));
    dialog.close();
    const { realShot } = (document.activeElement as HTMLElement).dataset;
    // Faster than any visitor: before the page hears that the Real Shot is closed.
    (link as HTMLElement).focus();
    await closed;
    return realShot === dialog.id;
  }, demo);
  expect(returned, 'the focus returns to the button').toBe(true);
  await expect(focused(page)).toHaveAccessibleName(/^Live demo/);
});
