import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests', // folder containing your *.spec.ts files
  timeout: 90000,      // increase test timeout for slow translation
  use: {
    headless: false,   // run browser visibly
    viewport: { width: 1280, height: 800 },
    ignoreHTTPSErrors: true,
  },
  retries: 1,           // retry once if fail
});
