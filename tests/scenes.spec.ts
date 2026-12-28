import { expect, test } from '@playwright/test';

// Written out on purpose, not imported from the site's own data: titles, actions and tools are
// the validated texts, addresses come from the project repositories.
const scenes = [
  {
    number: 'SC 01',
    piece: 'the lake',
    place: 'Lake Erie',
    camera: 'PAN →',
    drawing: 'A satellite passing over a lake at night',
    title: 'Spotting algae blooms from space',
    action:
      'Compared Sentinel-2 images of Lake Erie before and during the 2022 bloom, and mapped 1,693 km² of rising chlorophyll.',
    tools: 'Python · Sentinel-2 · NDCI',
    links: {},
  },
  {
    number: 'SC 02',
    piece: 'the field',
    place: 'US liquor stores',
    camera: 'ZOOM',
    drawing: 'Barley and vines growing from January to a golden peak in December',
    title: 'Forecasting a year of liquor sales',
    action:
      'Predicted monthly US liquor store sales for 2019 with two methods, each about 1.8% off on average.',
    tools: 'Python · ETS + ARIMA · Prophet',
    links: {},
  },
  {
    number: 'SC 03',
    piece: 'the lanterns',
    place: 'Stack Overflow',
    camera: 'TRACK ↑',
    drawing: 'Lanterns carrying question marks, rising to find their labels: sql, python and docker',
    title: 'Finding the right tag for every question',
    action:
      'Trained models to predict the main tag of a Stack Overflow post, then put them online with an app and an API.',
    tools: 'Python · BERT · Docker · CI/CD',
    links: {
      'Live demo': 'https://tag-prediction-zhang-jade-app.onrender.com',
      Code: 'https://github.com/jadezrx/ZHANG_Jade_poc_tag_prediction',
    },
  },
  {
    number: 'SC 04',
    piece: 'the stars',
    place: 'TMDB',
    camera: 'STATIC SHOT',
    drawing: 'A film strip crossing the starry sky, its stars turning from flat to 3D',
    title: '130 years of animated films',
    action:
      'Explored 15,456 films to show how animation boomed, and how 3D overtook 2D in about a decade.',
    tools: 'Python · pandas · seaborn',
    links: { Code: 'https://github.com/jadezrx/animation-movies-data-viz' },
  },
  {
    number: 'SC 05',
    piece: 'the house',
    place: 'Yuun',
    camera: 'PAN ←',
    drawing: 'A house lit up in the evening, with books in one window and a film playing in the other',
    title: 'A home for everything I watch and read',
    action:
      'Designed and built a web app that tracks my books, webtoons, shows, anime and films.',
    tools: 'TypeScript · Next.js · Supabase',
    links: {},
  },
];

test('the five Scenes are listed in order', async ({ page }) => {
  await page.goto('/');
  const projects = page.getByRole('region', { name: 'Projects' });
  await expect(projects.getByRole('heading', { level: 3 })).toHaveText(scenes.map((s) => s.title));
});

for (const scene of scenes) {
  test(`${scene.number} shows its project and only its own links`, async ({ page }) => {
    await page.goto('/');
    const sheet = page.getByRole('article', { name: scene.title });

    await expect(sheet.getByText(`${scene.number} · ${scene.piece}`, { exact: true })).toBeVisible();
    await expect(sheet.getByText(scene.place, { exact: true })).toBeVisible();
    await expect(sheet.getByText(scene.action, { exact: true })).toBeVisible();
    await expect(sheet.getByText(scene.tools, { exact: true })).toBeVisible();

    await expect(sheet.getByRole('link')).toHaveCount(Object.keys(scene.links).length);
    for (const [name, address] of Object.entries(scene.links)) {
      await expect(sheet.getByRole('link', { name })).toHaveAttribute('href', address);
    }
  });

  test(`${scene.number} has its drawing and camera note inside the sheet`, async ({ page }) => {
    await page.goto('/');
    const sheet = page.getByRole('article', { name: scene.title });
    const drawing = sheet.getByRole('img', { name: scene.drawing, exact: true });
    await expect(drawing).toBeVisible();
    await expect(sheet.getByText(scene.camera, { exact: true })).toBeVisible();

    const outer = (await sheet.boundingBox())!;
    const inner = (await drawing.boundingBox())!;
    expect(inner.x).toBeGreaterThan(outer.x);
    expect(inner.x + inner.width).toBeLessThan(outer.x + outer.width);
    expect(inner.width).toBeGreaterThan(outer.width * 0.8);
  });

  test(`${scene.number} has an address that brings it into view`, async ({ page }) => {
    await page.goto(`/#${scene.number.toLowerCase().replace(' ', '-')}`);
    const sheet = page.getByRole('article', { name: scene.title });
    await expect(sheet).toBeInViewport({ ratio: 1 });
  });
}
