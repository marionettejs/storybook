import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  optimizeDeps: { include: ['@mnjs/html/directives/live.js'] },
  test: {
    include: ['portable-testing/*.browser.js'],
    browser: {
      enabled: true,
      headless: true,
      provider: playwright({ launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } }),
      instances: [{ browser: 'chromium' }],
    },
  },
});
