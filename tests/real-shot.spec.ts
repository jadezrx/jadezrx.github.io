import { expect, test, type Locator, type Page } from '@playwright/test';

const lakeErie = 'Spotting algae blooms from space';
const opener = (page: Page, title = lakeErie) =>
  page.getByRole('article', { name: title }).getByRole('button', { name: 'See the real shot' });
const realShot = (page: Page, title = lakeErie) => page.getByRole('dialog', { name: title });

async function open(page: Page, title = lakeErie) {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  // As a visitor would: a Scene further along the held section is not on screen yet.
  await page.getByRole('link', { name: `: ${title}` }).first().click();
  await opener(page, title).click();
  await expect(realShot(page, title)).toBeVisible();
}

const before = /^Satellite view of western Lake Erie on June 28, 2022/;
const during = /^The same view on September 1, 2022/;
const result = /^Map of the change/;
const image = (page: Page, name: RegExp) => realShot(page).getByRole('img', { name });

/** Downloaded and drawn, not only present. */
const expectDrawn = (picture: Locator) =>
  expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);

// Written out on purpose, not imported from the site's own data: figures come from the project repositories.
const realShots = [
  {
    title: lakeErie,
    images: [before, during, result],
    findings: ['1,693 km²', '19%', '350 km²'],
    links: [],
  },
  {
    title: 'Forecasting a year of liquor sales',
    images: [/^Line chart of monthly sales/, /^Bar chart of the monthly forecast errors/],
    findings: ['1.8%', '0.01%', 'ARIMA added nothing'],
    links: [],
  },
  {
    title: 'Finding the right tag for every question',
    images: [/^The app in use/],
    findings: ['17,509', '63%', '83%'],
    links: ['Live demo', 'Code'],
  },
  {
    title: '130 years of animated films',
    images: [/^Area chart of animated films/, /^Bar chart of animated films/],
    findings: ['1,000', '5,000'],
    links: ['Code'],
  },
  {
    title: 'A home for everything I watch and read',
    images: [/^The Library page/, /^The Home page/, /^The page of one series/],
    findings: ['all five types'],
    links: [],
  },
];

for (const { title, images, findings, links } of realShots) {
  test(`the Real Shot of "${title}" shows its results, its account and its links`, async ({ page }) => {
    await open(page, title);
    const view = realShot(page, title);

    const next = view.getByRole('button', { name: 'Next image' });
    await expect(next).toHaveCount(images.length > 1 ? 1 : 0);
    for (const [step, name] of images.entries()) {
      if (step > 0) await next.click();
      await expect(view.getByRole('img')).toHaveCount(1);
      await expectDrawn(view.getByRole('img', { name }));
    }

    const answers = view.getByRole('definition');
    await expect(answers).toHaveCount(4);
    for (const finding of findings) await expect(answers.nth(2)).toContainText(finding);
    const words = (await answers.allTextContents()).join(' ').trim().split(/\s+/);
    expect(words.length).toBeLessThanOrEqual(100);

    await expect(view.getByRole('link')).toHaveCount(links.length);
    for (const name of links) {
      const link = view.getByRole('link', { name });
      await link.scrollIntoViewIfNeeded();
      // Scrolling lands on whole pixels, so the edge can miss by a fraction of one.
      await expect(link).toBeInViewport({ ratio: 0.99 });
    }
  });
}

test('it fills about 80% of a computer screen, and all of a phone', async ({ page, isMobile }) => {
  await open(page);
  const box = (await realShot(page).boundingBox())!;
  const screen = page.viewportSize()!;
  const share = isMobile ? 1 : 0.8;
  expect(box.width / screen.width).toBeCloseTo(share, 1);
  expect(box.height / screen.height).toBeCloseTo(share, 1);
});

test('its text answers the four questions in order', async ({ page }) => {
  await open(page);
  await expect(realShot(page).getByRole('term')).toHaveText([
    'The question',
    'What I did',
    'What I found',
    "What I'd do next",
  ]);
});

test('its images are downloaded only once it is open', async ({ page }) => {
  const images: string[] = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'image') images.push(request.url());
  });
  await page.goto('/');
  await opener(page).scrollIntoViewIfNeeded();
  await page.waitForLoadState('networkidle');
  expect(images).toEqual([]);

  await opener(page).click();
  await expect.poll(() => images.length).toBe(1);
});

test('buttons move between the lake before, during and the result', async ({ page }) => {
  await open(page);
  const next = realShot(page).getByRole('button', { name: 'Next image' });
  for (const [step, name] of [before, during, result].entries()) {
    if (step > 0) await next.click();
    await expect(realShot(page).getByRole('img')).toHaveCount(1);
    await expectDrawn(image(page, name));
    await expect(realShot(page).getByText(`${step + 1} / 3`)).toBeVisible();
  }
  await next.click();
  await expect(image(page, before)).toBeVisible();
  await realShot(page).getByRole('button', { name: 'Previous image' }).click();
  await expect(image(page, result)).toBeVisible();
});

test('the arrow keys move between images', async ({ page }) => {
  await open(page);
  await page.keyboard.press('ArrowRight');
  await expect(image(page, during)).toBeVisible();
  await page.keyboard.press('ArrowLeft');
  await expect(image(page, before)).toBeVisible();
});

test('a phone held sideways can zoom too', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone only');
  await page.setViewportSize({ width: 839, height: 412 });
  await open(page);
  const height = async () => (await image(page, before).boundingBox())!.height;
  const fitted = await height();
  await realShot(page).getByRole('button', { name: 'Zoom' }).tap();
  expect(await height()).toBeGreaterThan(fitted * 2);
});

test('a phone can zoom into an image and move around it', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone only');
  await open(page);
  const zoom = realShot(page).getByRole('button', { name: 'Zoom' });
  const width = async () => (await image(page, before).boundingBox())!.width;
  const fitted = await width();
  expect(fitted).toBeLessThanOrEqual(page.viewportSize()!.width);

  await zoom.tap();
  await expect(zoom).toHaveAttribute('aria-pressed', 'true');
  expect(await width()).toBeGreaterThan(fitted * 2);
  const zoomed = realShot(page).getByRole('region', { name: 'Zoomed image' });
  await zoomed.focus();
  const left = async () => (await image(page, before).boundingBox())!.x;
  const start = await left();
  await page.keyboard.press('ArrowRight');
  await expect.poll(left).toBeLessThan(start);
  await expect(zoom).toBeInViewport({ ratio: 1 });

  await zoom.tap();
  expect(await width()).toBeCloseTo(fitted, 0);
});

const waysOut: Record<string, (page: Page) => Promise<void>> = {
  'the cross': (page) => realShot(page).getByRole('button', { name: 'Close' }).click(),
  Escape: (page) => page.keyboard.press('Escape'),
  'a click outside': (page) => page.mouse.click(8, 8),
};

for (const [way, leave] of Object.entries(waysOut)) {
  test(`${way} closes it and returns to the same place`, async ({ page, isMobile }) => {
    test.skip(isMobile && way === 'a click outside', 'it fills the phone: there is no outside');
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    await opener(page).scrollIntoViewIfNeeded();
    const place = await page.evaluate(() => scrollY);
    expect(place).toBeGreaterThan(0);
    await opener(page).click();
    await expect(realShot(page)).toBeVisible();
    if (!isMobile) {
      await page.mouse.wheel(0, 600);
      await realShot(page).getByRole('term').first().click();
    }
    await expect(realShot(page)).toBeVisible();

    await leave(page);
    await expect(realShot(page)).toBeHidden();
    await expect(opener(page)).toBeFocused();
    expect(await page.evaluate(() => scrollY)).toBe(place);
  });
}

test('selecting text and letting go outside does not close it', async ({ page, isMobile }) => {
  test.skip(isMobile, 'computer only');
  await open(page);
  await realShot(page).getByRole('definition').first().hover();
  await page.mouse.down();
  await page.mouse.move(8, 8);
  await page.mouse.up();
  await expect(realShot(page)).toBeVisible();
});

test('Tab never reaches the page behind', async ({ page }) => {
  await open(page);
  const reached = new Set<string>();
  for (let press = 0; press < 12; press++) {
    await page.keyboard.press('Tab');
    reached.add(
      await page.evaluate(() => {
        const at = document.activeElement!;
        // Between two rounds, Tab leaves for the browser's own controls: the page has no focus then.
        if (at === document.body) return 'browser';
        return at.closest('dialog') ? 'real shot' : `behind: ${at.textContent}`;
      }),
    );
  }
  reached.delete('browser');
  expect([...reached]).toEqual(['real shot']);
});

for (const [width, height] of [[320, 568], [839, 412], [932, 430], [768, 1024], [1280, 560]]) {
  test(`everything in it can be reached at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page);
    for (const name of ['Close', 'Previous image', 'Next image']) {
      await expect(realShot(page).getByRole('button', { name })).toBeInViewport({ ratio: 1 });
    }
    const last = realShot(page).getByText('Contains modified Copernicus Sentinel data (2022)');
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport({ ratio: 1 });
    await expect(realShot(page).getByRole('button', { name: 'Close' })).toBeInViewport({ ratio: 1 });
    const { content, box } = await realShot(page).evaluate((dialog) => ({
      content: dialog.scrollWidth,
      box: dialog.clientWidth,
    }));
    expect(content).toBeLessThanOrEqual(box);
  });
}
