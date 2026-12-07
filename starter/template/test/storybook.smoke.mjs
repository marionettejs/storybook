import assert from 'node:assert/strict';
import { test } from 'node:test';

import { chromium } from 'playwright';
import { preview } from 'vite';

test('the generated site renders Counter Docs and runs play with a URL arg', { timeout: 30_000 }, async () => {
  const server = await preview({
    configFile: false,
    build: { outDir: 'storybook-static' },
    preview: { host: '127.0.0.1', port: 0 },
  });
  try {
    const { port } = server.httpServer.address();
    const url = `http://127.0.0.1:${port}`;
    const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE });
    try {
      const page = await browser.newPage();
      const response = await page.goto(`${url}/?path=/docs/examples-counter--docs`);
      assert.equal(response.status(), 200);
      const docs = page.frameLocator('#storybook-preview-iframe');
      await docs.getByRole('heading', { name: 'Counter', exact: true }).waitFor({ timeout: 10_000 });
      await docs.frameLocator('iframe[src*="viewMode=story"]').getByRole('button', { name: 'Clicks: 1' }).waitFor({ timeout: 10_000 });

      await page.goto(`${url}/iframe.html?id=examples-counter--default&viewMode=story&args=label:Votes`);
      await page.getByRole('button', { name: 'Votes: 1' }).waitFor({ timeout: 10_000 });
    } finally {
      await browser.close();
    }
  } finally {
    server.httpServer.closeAllConnections();
    await new Promise((resolve, reject) => server.httpServer.close(error => error ? reject(error) : resolve()));
  }
});
