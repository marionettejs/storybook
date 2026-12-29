import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { chromium } from 'playwright';
import { preview } from 'vite';

test('Counter works in Docs and retains its count across Controls', { timeout: 30_000 }, async () => {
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
      page.setDefaultTimeout(10_000);
      const response = await page.goto(`${url}/?path=/docs/examples-counter--docs`);
      assert.equal(response.status(), 200);
      const previewFrame = page.frameLocator('#storybook-preview-iframe');
      const first = previewFrame.frameLocator('iframe[title="Default"]').first();
      const second = previewFrame.frameLocator('iframe[title="Default"]').last();
      await first.getByRole('button', { name: 'Clicks: 1' }).click();
      await first.getByRole('button', { name: 'Clicks: 2' }).waitFor();
      await second.getByRole('button', { name: 'Clicks: 1' }).waitFor();
      await previewFrame.getByRole('switch', { name: /show code/i }).first().click();
      const source = previewFrame.locator('pre:visible').filter({ hasText: 'CounterView' }).first();
      const view = existsSync('src/counter.ts') ? 'src/counter.ts' : 'src/counter.js';
      const normalize = code => code.replaceAll('\r\n', '\n').trim();
      assert.equal(normalize(await source.innerText()), normalize(readFileSync(view, 'utf8')));

      await page.goto(`${url}/?path=/story/examples-counter--default&args=label:Score`);
      const score = previewFrame.getByRole('button', { name: 'Score: 1', exact: true });
      const mounted = await score.elementHandle();
      await score.focus();
      await page.keyboard.press('Enter');
      await previewFrame.getByRole('button', { name: 'Score: 2', exact: true }).waitFor();
      assert.equal(await mounted.evaluate(node => node === node.ownerDocument.activeElement), true);
      await page.locator('#control-label').fill('Stars');
      const stars = previewFrame.getByRole('button', { name: 'Stars: 2', exact: true });
      await stars.waitFor();
      assert.equal(await stars.evaluate((node, original) => node === original, mounted), true);
      await page.getByRole('tab', { name: /^Actions/ }).click();
      await page.getByRole('treeitem', { name: /onIncrement:.*2/ }).waitFor();
      await page.getByText('Votes', { exact: true }).click();
      await previewFrame.getByRole('button', { name: 'Votes: 1', exact: true }).waitFor();
      assert.equal(await mounted.evaluate(node => node.isConnected), false);
    } finally {
      await browser.close();
    }
  } finally {
    server.httpServer.closeAllConnections();
    await new Promise((resolve, reject) => server.httpServer.close(error => error ? reject(error) : resolve()));
  }
});
