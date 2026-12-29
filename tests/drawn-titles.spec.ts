import { expect, test, type Locator, type Page } from '@playwright/test';
import { drawn, finish, seekDrawing } from './drawing';
import { changedPixels, ink, pencil, pixelsOf } from './pixels';

const lamp = [245, 196, 81];

const titles = [
  { name: "Hi, I'm Jade.", colour: ink },
  { name: 'Projects', colour: lamp },
];

const heading = (page: Page, name: string) => page.getByRole('heading', { level: 2, name, exact: true });
const look = async (target: Locator) => (await target.screenshot()).toString('base64');

/** Opens the page and completes the Landscape, so that only a title can still be drawing. */
async function arrive(page: Page) {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await finish(page);
  await drawn(page);
}

/** Brings a title on screen and holds its drawing at the start. */
async function holdTitle(page: Page, title: Locator) {
  await title.scrollIntoViewIfNeeded();
  await expect.poll(() => seekDrawing(page, 0), { message: 'the title is drawing', intervals: [20] }).toBeGreaterThan(0);
}

for (const { name, colour } of titles) {
  test(`"${name}" is drawn in blue pencil, then ink, then colour`, async ({ page }) => {
    await arrive(page);
    const title = heading(page, name);
    await holdTitle(page, title);
    const at = async (moment: number) => {
      await seekDrawing(page, moment);
      const drawing = await look(title);
      return {
        pencil: await pixelsOf(page, drawing, pencil),
        ink: await pixelsOf(page, drawing, ink),
        colour: await pixelsOf(page, drawing, colour),
      };
    };

    expect(await at(0)).toEqual({ pencil: 0, ink: 0, colour: 0 });

    const pencilled = await at(450);
    expect(pencilled.pencil).toBeGreaterThan(100);
    expect(pencilled).toMatchObject({ ink: 0, colour: 0 });

    const inked = await at(1050);
    expect(inked.ink).toBeGreaterThan(100);

    const coloured = await at(1700);
    expect(coloured.pencil).toBeLessThan(pencilled.pencil / 4);
    expect(coloured.colour).toBeGreaterThan(inked.colour * 1.5 + 500);
  });
}

test('a title stays complete once drawn, and does not replay when the visitor comes back', async ({ page }) => {
  await arrive(page);
  for (const { name, colour } of titles) {
    const title = heading(page, name);
    await holdTitle(page, title);
    await finish(page);
    await drawn(page);
    const complete = await look(title);
    expect(await pixelsOf(page, complete, colour)).toBeGreaterThan(500);

    await page.evaluate(() => scrollTo(0, 0));
    await expect(title).not.toBeInViewport();
    await title.scrollIntoViewIfNeeded();
    // The browser announces what enters the screen with each frame it shows.
    await page.evaluate(async () => {
      for (let frame = 0; frame < 5; frame++) await new Promise(requestAnimationFrame);
    });
    expect(await seekDrawing(page, 0), 'nothing is drawing').toBe(0);
    expect(await changedPixels(page, complete, await look(title))).toBe(0);
  }
});

test('screen readers get each title once, before, during and after its drawing', async ({ page }) => {
  await arrive(page);
  for (const { name } of titles) {
    const title = heading(page, name);
    // What the browser itself hands to a screen reader, including generated text.
    const client = await page.context().newCDPSession(page);
    const expectOnce = async () => {
      const { nodes } = await client.send('Accessibility.getFullAXTree');
      const texts = (id: string): string[] => {
        const node = nodes.find(({ nodeId }) => nodeId === id)!;
        if (node.role?.value === 'StaticText') return node.ignored ? [] : [node.name!.value];
        return (node.childIds ?? []).flatMap(texts);
      };
      const found = nodes.filter((node) => node.role?.value === 'heading' && node.name?.value === name);
      expect(found.map(({ nodeId }) => texts(nodeId))).toEqual([[name]]);
    };
    await expectOnce();
    await holdTitle(page, title);
    await seekDrawing(page, 1050);
    await expectOnce();
    await finish(page);
    await expectOnce();
  }
});

test('nothing shifts during the drawing', async ({ page }) => {
  await arrive(page);
  for (const { name } of titles) {
    const title = heading(page, name);
    const layout = () =>
      title.evaluate((title) => {
        const next = title.nextElementSibling ?? title.closest('section')!.querySelector('nav')!;
        const boxes = [title, next].map((element) => element.getBoundingClientRect());
        const { scrollWidth, scrollHeight } = document.documentElement;
        return [...boxes.flatMap(({ x, y, width, height }) => [x, y + scrollY, width, height]), scrollWidth, scrollHeight];
      });
    const before = await layout();
    await holdTitle(page, title);
    for (const moment of [0, 450, 1050, 1600]) {
      await seekDrawing(page, moment);
      expect(await layout(), `at ${moment} ms`).toEqual(before);
    }
    await finish(page);
    await drawn(page);
    expect(await layout(), 'once complete').toEqual(before);
  }
});

test('a title already on screen on arrival is drawn too', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1400 });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const title = heading(page, titles[0].name);
  await expect(title).toBeInViewport({ ratio: 1 });
  await seekDrawing(page, 0);
  expect(await pixelsOf(page, await look(title), ink), 'not shown before it is drawn').toBe(0);
  await seekDrawing(page, 450);
  expect(await pixelsOf(page, await look(title), pencil)).toBeGreaterThan(100);
});

/** Every title is there, without anything to wait for. */
async function expectComplete(page: Page) {
  for (const { name, colour } of titles) {
    const title = heading(page, name);
    expect(await pixelsOf(page, await look(title), colour), name).toBeGreaterThan(500);
    expect(await title.evaluate((title) => title.getAnimations({ subtree: true }).length)).toBe(0);
  }
}

test('pausing the animations completes the titles, and resuming does not draw them', async ({ page, hasTouch }) => {
  await arrive(page);
  const pause = page.getByRole('button', { name: 'Pause animations' });
  for (const pressed of ['true', 'false']) {
    await (hasTouch ? pause.tap() : pause.click());
    await expect(pause).toHaveAttribute('aria-pressed', pressed);
  }
  await expectComplete(page);
});

test('asking for reduced motion during a drawing completes the titles', async ({ page }) => {
  await arrive(page);
  await holdTitle(page, heading(page, titles[0].name));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expectComplete(page);
});

test('the titles are complete when the scripts cannot be loaded', async ({ page }) => {
  await page.route('**/*.js', (route) => route.abort());
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expectComplete(page);
});

test('the titles are complete on paper', async ({ page }) => {
  await arrive(page);
  await page.emulateMedia({ media: 'print' });
  await expectComplete(page);
});

test.describe('with reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  test('the titles are complete on arrival', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expectComplete(page);
  });
});

test.describe('with scripts blocked', () => {
  test.use({ javaScriptEnabled: false });
  test('the titles are complete on arrival', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expectComplete(page);
  });
});
