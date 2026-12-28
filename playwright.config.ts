import { defineConfig, devices } from '@playwright/test';

const url = 'http://127.0.0.1:4329';

// Tests run against the built site, never the dev server.
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  timeout: 15_000,
  expect: { timeout: 3_000 },
  use: { baseURL: url, actionTimeout: 3_000 },
  projects: [
    { name: 'computer', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'node node_modules/astro/bin/astro.mjs build && node node_modules/astro/bin/astro.mjs preview --host 127.0.0.1 --port 4329',
    url,
    reuseExistingServer: false,
  },
});
