import { expect, test } from '@playwright/test';

test('About introduces Jade', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.getByText(
      "By day, I'm a data analyst who always asks why: why a price differs, why a model gets it wrong. By night, I rewatch animated films and try out new AI tools.",
    ),
  ).toBeVisible();
});

test('About gives the name and the current position', async ({ page }) => {
  await page.goto('/');
  const about = page.getByRole('region', { name: "Hi, I'm Jade." });
  await expect(about.getByRole('term')).toHaveText(['Name', 'Currently']);
  await expect(about.getByRole('definition')).toHaveText([
    'Jade Zhang',
    'Business Data Analyst apprentice @ Thales',
  ]);
});

test('the model sheet describes the Character to screen readers', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.getByRole('img', { name: /Jade.*red bobble hat.*front.*side.*back/ }),
  ).toBeVisible();
});

test('the six Episodes appear in order with their years', async ({ page }) => {
  await page.goto('/');
  const episodes = page.getByRole('list', { name: 'Previously on…' }).getByRole('listitem');
  await expect(episodes).toHaveText([
    /EP 01.*Foundations.*2022 – 2025/s,
    /EP 02.*Hong Kong.*Fall 2025/s,
    /EP 03.*Data & AI.*2025 – 2027/s,
    /EP 04.*INRAE · SELMET.*2026/s,
    /EP 05.*Thales.*2026 – now.*Business Data Analyst apprentice, Value & Pricing/s,
    /EP 06.*Coming soon….*A new job or an adventure abroad\. Your team, maybe\?/s,
  ]);
  for (const episode of await episodes.all()) await expect(episode).toBeVisible();
  await expect(episodes.last()).not.toHaveText(/20\d\d/);
});

test.describe('on a phone', () => {
  for (const width of [320, 412]) {
    test(`the model sheet is legible and the Episodes stack at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/');
      await page.evaluate(() => document.fonts.ready);

      const sheet = page.getByRole('img', { name: /^Jade drawn/ });
      for (const text of ['top of hat', 'chin', 'feet', 'FRONT', 'SIDE', 'BACK']) {
        const box = await sheet.getByText(text, { exact: true }).boundingBox();
        expect(box!.height, text).toBeGreaterThanOrEqual(11);
      }

      const episodes = page.getByRole('list', { name: 'Previously on…' }).getByRole('listitem');
      await expect(episodes).toHaveCount(6);
      let bottom = 0;
      for (const episode of await episodes.all()) {
        const box = (await episode.boundingBox())!;
        expect(box.y).toBeGreaterThanOrEqual(bottom);
        expect(box.x + box.width).toBeLessThanOrEqual(width);
        bottom = box.y + box.height;
      }
    });
  }
});

test('the credits link to LinkedIn and GitHub only', async ({ page }) => {
  await page.goto('/');
  const credits = page.getByRole('contentinfo');
  await expect(credits.getByText('Directed, modelled and data-wrangled by Jade Zhang')).toBeVisible();
  await expect(credits.getByRole('link')).toHaveText(['LinkedIn', 'GitHub']);
  await expect(credits.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute(
    'href',
    'https://www.linkedin.com/in/zhang-jade',
  );
  await expect(credits.getByRole('link', { name: 'GitHub' })).toHaveAttribute(
    'href',
    'https://github.com/jadezrx',
  );
});
