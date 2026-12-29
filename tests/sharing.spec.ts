import { expect, test } from '@playwright/test';

const site = 'https://jadezrx.github.io/';
const title = 'Jade Zhang · Data analyst';
const description =
  "Jade Zhang's portfolio, told as a night-time animated film: five data and AI projects, one landscape.";

test('a shared link has a title, a description and a preview image', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(title);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', description);

  const shared = (property: string) => page.locator(`meta[property="og:${property}"]`);
  await expect(shared('type')).toHaveAttribute('content', 'website');
  await expect(shared('url')).toHaveAttribute('content', site);
  await expect(shared('title')).toHaveAttribute('content', title);
  await expect(shared('description')).toHaveAttribute('content', description);
  await expect(shared('image:alt')).toHaveAttribute('content', /Jade Zhang/);
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');

  // Networks only follow a complete address, and crop what is not 1200 × 630.
  const address = (await shared('image').getAttribute('content'))!;
  expect(address.startsWith(site)).toBe(true);
  const size = await page.evaluate(async (src) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    return [image.naturalWidth, image.naturalHeight];
  }, address.replace(site, '/'));
  expect(size).toEqual([1200, 630]);
  await expect(shared('image:width')).toHaveAttribute('content', '1200');
  await expect(shared('image:height')).toHaveAttribute('content', '630');
});

test('the browser tab has an icon', async ({ page, request }) => {
  await page.goto('/');
  const icon = await page.locator('link[rel="icon"]').getAttribute('href');
  expect((await request.get(icon!)).ok()).toBe(true);
});
