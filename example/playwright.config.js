import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './test',
  outputDir: './dist/test-results',
  reporter: [['list'], ['html', { outputFolder: 'dist/playwright-report', open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:6198',
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE },
  },
  webServer: [{
    command: 'npm exec -- vite preview --outDir dist/storybook --host 127.0.0.1 --port 6198 --strictPort',
    url: 'http://127.0.0.1:6198',
  }, {
    command: 'npm exec -- storybook dev --ci --host 127.0.0.1 --port 6171',
    url: 'http://127.0.0.1:6171/index.json',
    env: { CI: '1', STORYBOOK_DISABLE_TELEMETRY: '1' },
  }],
});
