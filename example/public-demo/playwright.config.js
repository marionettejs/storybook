import { fileURLToPath } from 'node:url';

import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  outputDir: '../dist/public-demo-test-results',
  use: {
    baseURL: 'http://127.0.0.1:6199',
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE },
  },
  webServer: {
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    command: 'python3 -m http.server 6199 --bind 127.0.0.1 --directory dist/demo-site',
    url: 'http://127.0.0.1:6199/storybook/index.json',
  },
});
