import { expect, test, type Page } from '@playwright/test';
import { changedPixels } from './changedPixels';

const scenes = [
  { piece: 'the lake', address: 'sc-01', title: 'Spotting algae blooms from space' },
  { piece: 'the field', address: 'sc-02', title: 'Forecasting a year of liquor sales' },
  { piece: 'the lanterns', address: 'sc-03', title: 'Finding the right tag for every question' },
  { piece: 'the stars', address: 'sc-04', title: '130 years of animated films' },
  { piece: 'the house', address: 'sc-05', title: 'A home for everything I watch and read' },
];
const lamp = 'rgb(245, 196, 81)';

const sheet = (page: Page, index: number) => page.getByRole('article', { name: scenes[index].title });
const labels = (page: Page) => page.getByRole('navigation', { name: 'Scenes assembled' });
const label = (page: Page, index: number) =>
  labels(page).getByRole('link', { name: scenes[index].piece, exact: true });
const credits = (page: Page) => page.getByText(/^Directed, modelled/);
const box = async (page: Page, index: number) => (await sheet(page, index).boundingBox())!;

/** Side by side in the held section, one under the other in the list. */
async function expectLayout(page: Page, layout: 'held' | 'list') {
  await expect
    .poll(async () => {
      const [first, second] = [await box(page, 0), await box(page, 1)];
      return second.x >= first.x + first.width ? 'held' : second.y >= first.y + first.height ? 'list' : 'broken';
    })
    .toBe(layout);
}

async function arrive(page: Page, address = '') {
  await page.goto(`/${address}`);
  await page.evaluate(() => document.fonts.ready);
}

/** Lets the browser show the effect of a scroll. */
const settle = (page: Page) =>
  page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

/** The Scene stays fully in sight: checked again once the browser has settled. */
async function expectInView(page: Page, index: number) {
  await expect(sheet(page, index)).toBeInViewport({ ratio: 0.99 });
  await settle(page);
  await expect(sheet(page, index)).toBeInViewport({ ratio: 0.99 });
}

async function expectLit(page: Page, count: number) {
  for (const index of scenes.keys()) {
    const target = label(page, index);
    if (index < count) await expect(target.getByTestId('label')).toHaveCSS('background-color', lamp);
    else await expect(target.getByTestId('label')).not.toHaveCSS('background-color', lamp);
  }
}

/** Every way to bring a Scene into view must work in both layouts. */
function reachesEveryScene() {
  for (const [index, { piece, address, title }] of scenes.entries()) {
    test(`the label "${piece}" brings its Scene into view and lights up`, async ({ page, hasTouch }) => {
      await arrive(page, '#projects');
      await (hasTouch ? label(page, index).tap() : label(page, index).click());
      await expectInView(page, index);
      await expect(label(page, index)).toHaveAttribute('aria-current', 'true');
      await expect(labels(page).locator('[aria-current]')).toHaveCount(1);
      await expect(label(page, index)).toBeInViewport({ ratio: 1 });
      await expectLit(page, index + 1);
    });

    test(`the Piece and the address of "${piece}" reach its Scene`, async ({ page }) => {
      await arrive(page);
      await page.getByRole('link', { name: `: ${title}` }).first().click();
      await expectInView(page, index);
      await arrive(page, `?shared#${address}`);
      await page.waitForLoadState('load');
      await expectInView(page, index);
    });
  }

  test('Back and Forward return to the Scenes', async ({ page }) => {
    await arrive(page, '#projects');
    await label(page, 1).click();
    await expectInView(page, 1);
    await label(page, 3).click();
    await expectInView(page, 3);
    await page.goBack();
    await expectInView(page, 1);
    await page.goForward();
    await expectInView(page, 3);
  });

  test('after a label, Tab goes on inside its Scene', async ({ page }) => {
    await arrive(page, '#projects');
    await label(page, 2).focus();
    await page.keyboard.press('Enter');
    await expectInView(page, 2);
    await page.keyboard.press('Tab');
    await expect(sheet(page, 2).getByRole('button', { name: 'See the real shot' })).toBeFocused();
  });

  test('Tab, both ways, only stops where the visitor can see', async ({ page }) => {
    await arrive(page);
    await labels(page).getByRole('link').first().focus();
    const stops = 5 + 5 + 3;
    const expectSeen = async () => {
      const stop = page.locator(':focus');
      await expect(stop).toBeInViewport({ ratio: 0.99 });
      const covered = await stop.evaluate((element) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        const top = document.elementFromPoint(x + width / 2, y + height / 2);
        return !(top && (element.contains(top) || top.contains(element)));
      });
      expect(covered, await stop.textContent() ?? '').toBe(false);
    };
    for (let stop = 1; stop < stops; stop++) {
      await page.keyboard.press('Tab');
      await expectSeen();
    }
    await expect(page.locator(':focus')).toHaveText(/See the real shot/);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'LinkedIn' })).toBeFocused();
    for (let stop = 0; stop < stops; stop++) {
      await page.keyboard.press('Shift+Tab');
      await expectSeen();
    }
    await expect(label(page, 0)).toBeFocused();
  });
}

test.describe('on a computer', () => {
  test.skip(({ isMobile }) => isMobile, 'computer only');

  test('the section holds while the five Scenes pass, then the page goes on', async ({ page }) => {
    await arrive(page, '#projects');
    await expectLayout(page, 'held');
    const title = page.getByRole('heading', { level: 2, name: 'Projects' });
    const held = (await title.boundingBox())!.y;
    await page.mouse.move(640, 400);

    const passed = new Set<number>();
    for (let turn = 0; turn < 30 && !(await credits(page).isVisible() && passed.size === 5); turn++) {
      for (const index of scenes.keys()) {
        const { x, width } = await box(page, index);
        if (x < 0 || x + width > 1280) continue;
        passed.add(index);
        expect((await title.boundingBox())!.y, 'the section holds').toBeCloseTo(held, 0);
      }
      const before = await page.evaluate(() => scrollY);
      await page.mouse.wheel(0, 200);
      await page.waitForFunction((y) => scrollY > y, before);
    }
    expect([...passed]).toEqual([0, 1, 2, 3, 4]);

    await page.mouse.wheel(0, 5000);
    await expect(credits(page)).toBeInViewport({ ratio: 1 });
  });

  test('the Scenes move in proportion to scrolling, both ways, and stay where they are left', async ({ page }) => {
    await arrive(page, '#projects');
    await expectLayout(page, 'held');
    const start = await page.evaluate(() => scrollY);
    const at = async (distance: number) => {
      await page.evaluate((y) => scrollTo(0, y), start + distance);
      await settle(page);
      return (await box(page, 0)).x;
    };
    const origin = await at(0);
    const step = origin - (await at(300));
    expect(step).toBeGreaterThan(100);
    expect(origin - (await at(900))).toBeCloseTo(step * 3, 0);
    expect(origin - (await at(1500))).toBeCloseTo(step * 5, 0);
    expect(origin - (await at(600))).toBeCloseTo(step * 2, 0);
    // No forced stop, which only time can show: nothing pulls the page to a Scene once the visitor lets go.
    const left = await page.evaluate(() => scrollY);
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => scrollY)).toBe(left);
    expect(await at(0)).toBeCloseTo(origin, 0);
  });

  test('labels light up one by one along the way, and go out on the way back', async ({ page }) => {
    await arrive(page, '#projects');
    await expectLit(page, 1);
    const start = await page.evaluate(() => scrollY);
    const seen: number[] = [];
    const count = () =>
      labels(page).getByRole('link').evaluateAll(
        (links, lamp) => links.filter((link) => getComputedStyle(link.querySelector('[data-testid="label"]')!).backgroundColor === lamp).length,
        lamp,
      );
    for (let distance = 0; distance <= 2200; distance += 100) {
      await page.evaluate((y) => scrollTo(0, y), start + distance);
      await settle(page);
      const lit = await count();
      if (lit !== seen.at(-1)) seen.push(lit);
    }
    expect(seen).toEqual([1, 2, 3, 4, 5]);
    await page.evaluate((y) => scrollTo(0, y), start);
    await expectLit(page, 1);
  });

  test('drawings shift slightly in depth while the Scenes travel', async ({ page }) => {
    await arrive(page, '#sc-02');
    await expectLayout(page, 'held');
    // The whole Scene moves too: only what shifts inside its frame can change the picture.
    const drawing = sheet(page, 1).getByRole('img');
    const look = async () => (await drawing.screenshot()).toString('base64');
    const before = await look();
    const { x, width, height } = (await drawing.boundingBox())!;
    await page.mouse.move(640, 400);
    await page.mouse.wheel(0, 200);
    await expect.poll(async () => (await drawing.boundingBox())!.x).toBeCloseTo(x - 200, 0);
    const changed = await changedPixels(page, before, await look());
    expect(changed).toBeGreaterThan(200);
    expect(changed, 'slightly').toBeLessThan((width * height) / 4);
  });

  reachesEveryScene();

  test('Tab brings the whole Scene into view, not only its button', async ({ page }) => {
    await page.setViewportSize({ width: 960, height: 720 });
    await arrive(page, '#sc-01');
    await expectInView(page, 0);
    await sheet(page, 0).getByRole('button', { name: 'See the real shot' }).focus();
    await page.keyboard.press('Tab');
    await expect(sheet(page, 1).getByRole('button', { name: 'See the real shot' })).toBeFocused();
    await expectInView(page, 1);
  });

  test('closing a Real Shot returns to the same position, even from a Scene cut by the edge', async ({ page }) => {
    await arrive(page, '#sc-02');
    await expectInView(page, 1);
    // Leaves the button of Scene 02 half out of the window.
    const button = sheet(page, 1).getByRole('button', { name: 'See the real shot' });
    const start = await page.evaluate(() => scrollY);
    const { x, y, width, height } = (await button.boundingBox())!;
    await page.evaluate((to) => scrollTo(0, to), start + x + width / 2);
    await expect.poll(async () => (await button.boundingBox())!.x).toBeLessThan(0);
    const place = { scroll: await page.evaluate(() => scrollY), sheet: (await box(page, 1)).x };

    for (const leave of ['Escape', 'Close']) {
      await page.mouse.click(10, y + height / 2);
      const view = page.getByRole('dialog', { name: scenes[1].title });
      await expect(view).toBeVisible();
      if (leave === 'Escape') await page.keyboard.press('Escape');
      else await view.getByRole('button', { name: 'Close' }).click();
      await expect(view).toBeHidden();
      await expect(button).toBeFocused();
      expect(await page.evaluate(() => scrollY)).toBe(place.scroll);
      expect((await box(page, 1)).x).toBe(place.sheet);
    }
  });

  test('resizing switches layout and keeps the visitor at the same Scene', async ({ page }) => {
    await arrive(page, '#sc-04');
    await expectInView(page, 3);
    for (const [width, height, layout] of [
      [1000, 720, 'held'],
      [800, 720, 'list'],
      [1600, 900, 'held'],
      [1280, 500, 'list'],
      [1280, 720, 'held'],
    ] as const) {
      await page.setViewportSize({ width, height });
      await expectLayout(page, layout);
      if (height > 600) await expectInView(page, 3);
      else await expect(sheet(page, 3)).toBeInViewport({ ratio: 0.5 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    }
  });

  test('resizing above or below the section leaves the visitor there', async ({ page }) => {
    await arrive(page);
    await page.setViewportSize({ width: 800, height: 720 });
    await expectLayout(page, 'list');
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await expect(credits(page)).toBeInViewport();
    await page.setViewportSize({ width: 1280, height: 720 });
    await expectLayout(page, 'held');
    await expect(credits(page)).toBeInViewport();
  });

  test('reloading the page keeps the place in the held section', async ({ page }) => {
    await arrive(page, '#sc-02');
    await expectInView(page, 1);
    const place = await page.evaluate(() => scrollY);
    await page.evaluate((y) => scrollTo(0, y), place + 700);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(place + 700);
    await page.reload();
    await page.evaluate(() => document.fonts.ready);
    await expectLayout(page, 'held');
    await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(place + 700, -1);
  });

  test('asking for reduced motion during the visit brings the list', async ({ page }) => {
    await arrive(page, '#sc-03');
    await expectLayout(page, 'held');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expectLayout(page, 'list');
    await expectInView(page, 2);
  });

  for (const [width, height] of [[960, 720], [1366, 640], [1920, 1080], [2560, 1300]]) {
    test(`a held Scene is never cut at ${width}×${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await arrive(page, '#projects');
      await expectLayout(page, 'held');
      for (const index of scenes.keys()) {
        await label(page, index).click();
        await expectInView(page, index);
      }
    });
  }

  test('a window too short for a Scene gets the list', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 560 });
    await arrive(page);
    await expectLayout(page, 'list');
  });
});

test.describe('on a touch screen', () => {
  test.skip(({ isMobile }) => !isMobile, 'phone only');

  for (const [device, width, height] of [['phone', 412, 839], ['tablet', 1180, 820]] as const) {
    test(`a ${device} gets the list`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await arrive(page);
      await expectLayout(page, 'list');
    });
  }

  reachesEveryScene();
});

test.describe('with reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('the Scenes are listed', async ({ page }) => {
    await arrive(page);
    await expectLayout(page, 'list');
  });

  test.describe('on a computer', () => {
    test.skip(({ isMobile }) => isMobile, 'computer only');
    reachesEveryScene();

    test('in a tall window, only the Scenes reached are lit', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 1400 });
      await arrive(page, '#projects');
      for (const index of [0, 1, 2]) {
        await label(page, index).click();
        await expectInView(page, index);
        await expectLit(page, index + 1);
      }
      await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
      await expectLit(page, 5);
    });
  });
});

test.describe('with scripts blocked', () => {
  test.use({ javaScriptEnabled: false });

  test('the Scenes are listed and the labels lead to them', async ({ page }) => {
    await page.goto('/');
    await expectLayout(page, 'list');
    await label(page, 3).click();
    await expect(sheet(page, 3)).toBeInViewport({ ratio: 0.99 });
  });
});
