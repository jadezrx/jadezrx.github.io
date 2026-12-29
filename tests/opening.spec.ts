import { expect, test } from '@playwright/test';

test('a visitor sees the name and the opening sentence on arrival', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { level: 1, name: 'Jade Zhang' })).toBeInViewport();
  await expect(
    page.getByText('Data analyst. Every piece of this scene is a project. Pick one, or scroll.'),
  ).toBeInViewport();
});

test('the menu offers only Projects and About, and the initials return to the top', async ({ page }) => {
  await page.goto('/');
  const menu = page.getByRole('navigation', { name: 'Main' });
  await expect(menu.getByRole('link')).toHaveText(['JZ', 'Projects', 'About']);

  await menu.getByRole('link', { name: 'Projects' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Projects' })).toBeInViewport();

  await page.goto('/');
  await menu.getByRole('link', { name: 'About' }).click();
  await expect(page.getByRole('heading', { level: 2, name: "Hi, I'm Jade." })).toBeInViewport();

  await menu.getByRole('link', { name: 'Jade Zhang' }).click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});
