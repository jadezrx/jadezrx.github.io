import { expect, test } from '@playwright/test';

test('the first Tab stop skips to the main content', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to main content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport({ ratio: 1 });

  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await expect(page.getByRole('main')).toBeInViewport();
});

test('the four typefaces come from the site itself', async ({ page, baseURL }) => {
  const origins = new Set<string>();
  page.on('request', (request) => origins.add(new URL(request.url()).origin));
  await page.goto('/');

  const loaded = () =>
    page.evaluate(async () => {
      await document.fonts.ready;
      const faces = [...document.fonts].filter((face) => face.status === 'loaded');
      return [...new Set(faces.map((face) => face.family.replaceAll('"', '')))].sort();
    });
  await expect.poll(loaded).toEqual(['Caveat', 'Courier Prime', 'Fraunces', 'Inter']);
  expect([...origins]).toEqual([baseURL]);
});

for (const width of [320, 412, 768, 1280]) {
  test(`the page never scrolls sideways at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const { content, screen } = await page.evaluate(() => ({
      content: document.documentElement.scrollWidth,
      screen: document.documentElement.clientWidth,
    }));
    expect(content).toBeLessThanOrEqual(screen);
  });
}

test.describe('with scripts blocked', () => {
  test.use({ javaScriptEnabled: false });

  test('the texts, Scenes and links remain readable', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: 'Jade Zhang' })).toBeVisible();
    await expect(page.getByText(/^Data analyst\. Every piece/)).toBeVisible();
    await expect(page.getByText(/^By day, I'm a data analyst/)).toBeVisible();
    await expect(page.getByText(/^Directed, modelled/)).toBeVisible();

    const sheets = await page.getByRole('article').all();
    expect(sheets).toHaveLength(5);
    for (const sheet of sheets) {
      await expect(sheet.getByRole('heading', { level: 3 })).toBeVisible();
      for (const text of await sheet.getByRole('definition').all()) await expect(text).toBeVisible();
    }

    const links = page.getByRole('link');
    await expect(links).toHaveText([
      'Skip to main content',
      'JZ',
      'Projects',
      'About',
      'SC 01 · the lake',
      'SC 02 · the field',
      'SC 03 · the lanterns',
      'SC 04 · the stars',
      'SC 05 · the house',
      'me, by the fire → about',
      /^\s*the\s+lake\s*$/,
      /^\s*the\s+field\s*$/,
      /^\s*the\s+lanterns\s*$/,
      /^\s*the\s+stars\s*$/,
      /^\s*the\s+house\s*$/,
      /^Live demo/,
      /^Code/,
      /^Code/,
      'LinkedIn',
      'GitHub',
    ]);
    for (const link of await links.all()) await expect(link).toBeVisible();
    await expect(page.getByRole('button')).toHaveCount(0);
  });
});
