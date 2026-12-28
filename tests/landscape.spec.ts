import { expect, test, type Locator } from '@playwright/test';
import { apart } from './apart';
import { changedPixels } from './changedPixels';

const pieces = [
  { label: 'SC 01 · the lake', title: 'Spotting algae blooms from space' },
  { label: 'SC 02 · the field', title: 'Forecasting a year of liquor sales' },
  { label: 'SC 03 · the lanterns', title: 'Finding the right tag for every question' },
  { label: 'SC 04 · the stars', title: '130 years of animated films' },
  { label: 'SC 05 · the house', title: 'A home for everything I watch and read' },
];
const character = 'me, by the fire: about Jade';
/** The blue-pencil text of a link, whole on a computer and shortened on a phone. */
const annotationOf = (link: Locator) => link.getByText(/^(SC \d\d · the \w+|me, by the fire → about)$/);
const names = [...pieces.map(({ label, title }) => `${label}: ${title}`), character];

for (const { label, title } of pieces) {
  const name = `${label}: ${title}`;

  test(`${label} leads to its Scene from the Piece and from its annotation`, async ({
    page,
    hasTouch,
  }) => {
    const link = page.getByRole('link', { name, exact: true });
    for (const target of [link, annotationOf(link)]) {
      await page.goto('/');
      await (hasTouch ? target.tap() : target.click());
      await expect(page.getByRole('article', { name: title })).toBeInViewport({ ratio: 1 });
    }
  });
}

test('the Character leads to About from the drawing and from its annotation', async ({
  page,
  hasTouch,
}) => {
  const link = page.getByRole('link', { name: character, exact: true });
  for (const target of [link, annotationOf(link)]) {
    await page.goto('/');
    await (hasTouch ? target.tap() : target.click());
    await expect(page.getByRole('heading', { level: 2, name: "Hi, I'm Jade." })).toBeInViewport();
  }
});

test('the firelight does not take the clicks of its neighbours', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the lake and the house are away from the fire on a phone');
  const lake = page.getByRole('link', { name: pieces[0].label });
  await page.goto('/');
  const water = (await lake.boundingBox())!;
  await lake.click({ position: { x: water.width * 0.86, y: water.height / 2 } });
  await expect(page).toHaveURL(/#sc-01$/);

  await page.goto('/');
  const house = annotationOf(page.getByRole('link', { name: pieces[4].label }));
  await house.click({ position: { x: 3, y: 16 } });
  await expect(page).toHaveURL(/#sc-05$/);
});

test('each Piece is one keyboard stop, in Scene order, then the Character', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation').getByRole('link', { name: 'About' }).focus();
  for (const name of names) {
    await page.keyboard.press('Tab');
    const link = page.getByRole('link', { name, exact: true });
    await expect(link).toBeFocused();
    await expect(link).toBeInViewport();
  }
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 2, name: "Hi, I'm Jade." })).toBeInViewport();
});

// The colour change must not depend on motion, and still loops keep the comparison exact.
test.describe('with reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  for (const name of names) {
    test(`"${name}" lights up with its annotation on hover and on keyboard focus`, async ({
      page,
      hasTouch,
    }) => {
      await page.goto('/');
      await page.evaluate(() => document.fonts.ready);
      const link = page.getByRole('link', { name, exact: true });
      const annotation = annotationOf(link);
      await link.scrollIntoViewIfNeeded();
      const look = async () => ({
        annotation: (await annotation.screenshot()).toString('base64'),
        drawing: (await link.screenshot({ mask: [annotation] })).toString('base64'),
      });
      const dark = await look();
      const expectLit = async (lit: boolean) => {
        const now = await look();
        for (const part of ['annotation', 'drawing'] as const) {
          const changed = await changedPixels(page, dark[part], now[part]);
          expect(changed > 20, `${part}: ${changed} pixels changed`).toBe(lit);
        }
      };

      if (!hasTouch) {
        await link.hover();
        await expectLit(true);
        await page.mouse.move(0, 0);
        await expectLit(false);
      }

      await page.getByRole('navigation').getByRole('link', { name: 'About' }).focus();
      for (let stop = 0; stop <= names.indexOf(name); stop++) await page.keyboard.press('Tab');
      await expect(link).toBeFocused();
      await expectLit(true);
    });
  }
});

test('annotations are shortened on a phone and whole on a computer', async ({ page, isMobile }) => {
  await page.goto('/');
  for (const { label } of pieces) {
    const [number, piece] = label.split(' · ');
    const link = page.getByRole('link', { name: label });
    await expect(link.getByText(piece, { exact: true })).toBeVisible();
    await expect(link.getByText(`${number} ·`, { exact: true })).toBeVisible({ visible: !isMobile });
  }
});

for (const [width, height] of [[320, 568], [412, 839], [768, 1024], [960, 600], [1280, 720], [1920, 1080]]) {
  test(`every annotation is legible and every target comfortable at ${width}×${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);

    const menu = page.getByRole('navigation').getByRole('link');
    const texts = [
      ...(await menu.all()),
      page.getByRole('heading', { level: 1 }),
      page.getByText(/^Data analyst\. Every/),
      page.getByRole('button', { name: 'Pause animations' }),
    ];
    const boxes = [];
    for (const text of texts) boxes.push({ is: await text.textContent(), ...(await text.boundingBox())! });

    for (const name of names) {
      const link = page.getByRole('link', { name, exact: true });
      const target = (await link.boundingBox())!;
      expect(target.width, name).toBeGreaterThanOrEqual(44);
      expect(target.height, name).toBeGreaterThanOrEqual(44);

      const box = (await annotationOf(link).boundingBox())!;
      expect(box.x, name).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width, name).toBeLessThanOrEqual(width);
      for (const other of boxes) {
        expect(apart(box, other), `${name} is clear of ${other.is}`).toBe(true);
      }
      boxes.push({ is: name, ...box });
    }
  });
}
