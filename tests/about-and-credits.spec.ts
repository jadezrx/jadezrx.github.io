import { expect, test } from '@playwright/test';

test('About introduces Jade', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.getByText(
      "By day, I'm a data analyst who always asks why: why a price differs, why a model gets it wrong. By night, I rewatch animated films and try out new AI tools.",
    ),
  ).toBeVisible();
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
