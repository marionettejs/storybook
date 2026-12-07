import { expect, test } from '@playwright/test';

test('typed Marionette args populate Docs and the static component manifest', async ({ page, request }) => {
  await page.goto('/?path=/docs/examples-typed-choice--docs');
  const docs = page.frameLocator('#storybook-preview-iframe');
  await expect(docs.getByText('Heading on the choice panel.')).toBeVisible();
  await expect(docs.getByText('Sets the emphasis of the choice.')).toBeVisible();
  await expect(docs.getByRole('radio', { name: 'strong' })).toBeVisible();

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
