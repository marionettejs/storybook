import { expect, test } from '@playwright/test';

test('typed Marionette View constructor args populate Docs and the static component manifest', async ({ page, request }) => {
  await page.goto('/?path=/docs/examples-typed-choice--docs');
  const docs = page.frameLocator('#storybook-preview-iframe');
  await expect(docs.getByText('Heading on the choice panel.')).toBeVisible();
  await expect(docs.getByText('Sets the emphasis of the choice.')).toBeVisible();
  await expect(docs.getByRole('radio', { name: 'strong' })).toBeVisible();

  await docs.getByRole('switch', { name: /Show code/i }).first().click();
  await expect(docs.locator('pre').filter({ hasText: 'new ChoicePanel(' }).first()).toContainText('region.show(choice);');

  const output = await request.get('/manifests/components.json');
  expect(output.ok()).toBe(true);
  const manifest = await output.json();
  expect(manifest.meta?.docgen).toBe('marionette-typescript');
  expect(manifest.components['examples-typed-choice']).toBeDefined();

  const docgen = await request.get('/services/core/docgen/examples-typed-choice.json');
  expect(docgen.ok()).toBe(true);
  const payload = (await docgen.json()).components['examples-typed-choice'];
  expect(payload.argTypes.emphasis.type).toEqual({ name: 'enum', value: ['quiet', 'strong'], required: true });
  expect(payload.argTypes.selected.type).toEqual({ name: 'number', required: false });
  expect(payload.argTypes.onSelect.control).toBe(false);
});

test('docgen can be disabled and does not require TypeScript for JavaScript stories', async () => {
  const { copyFile, mkdtemp, rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { pathToFileURL } = await import('node:url');
  const location = new URL('docgen-preset.js', import.meta.resolve('storybook-framework-marionette-vite/preset'));
  const installed = await import(location.href);
  const options = docgen => ({ presets: { apply: async () => ({ options: { docgen } }) } });
  expect(await installed.features({}, options(undefined))).toEqual({});
  expect(await installed.features({}, options(true))).toMatchObject({ docgenServer: true, componentsManifest: true });
  expect(await installed.features({ existing: true }, options(false))).toEqual({ existing: true });

  // This preset lives outside the consumer's module tree and cannot resolve its TypeScript peer.
  const dir = await mkdtemp(join(tmpdir(), 'marionette-docgen-without-typescript-'));
  try {
    const entry = join(dir, 'docgen-preset.mjs');
    await copyFile(location, entry);
    const noTypeScript = await import(pathToFileURL(entry).href);
    expect(await noTypeScript.features({ existing: true }, options(undefined))).toEqual({ existing: true });
    await expect(noTypeScript.features({}, options(true))).rejects.toThrow('docgen needs TypeScript');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
