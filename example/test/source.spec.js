import { expect, test } from '@playwright/test';

test('Code and Docs show Marionette usage; Controls update the Code snippet', async ({ page }) => {
  await page.goto('/?path=/story/examples-draft-editor--blank');
  const frame = page.frameLocator('#storybook-preview-iframe');
  await expect(frame.getByRole('heading', { name: 'New draft' })).toBeVisible();

  await page.getByRole('tab', { name: /^Code/ }).click();
  const code = page.getByRole('tabpanel').filter({ hasText: 'new DraftEditor(' });
  await expect(code).toContainText('new Region(');
  await expect(code).toContainText('New draft');
  await expect(code).not.toContainText('<marionette-story');

  await page.getByRole('tab', { name: /^Controls/ }).click();
  await page.locator('#control-title').fill('Renamed in Controls');
  await expect(frame.getByRole('heading', { name: 'Renamed in Controls' })).toBeVisible();
  await page.getByRole('tab', { name: /^Code/ }).click();
  await expect(code).toContainText('Renamed in Controls');

  await page.goto('/?path=/docs/examples-draft-editor--docs');
  await frame.getByRole('switch', { name: /Show code/i }).first().click();
  await expect(frame.locator('pre').filter({ hasText: 'new DraftEditor(' }).first()).toContainText('new Region(');
});

test('An authored snippet overrides the generated Marionette snippet', async ({ page }) => {
  await page.goto('/?path=/story/examples-draft-editor--prefilled');
  await page.getByRole('tab', { name: /^Code/ }).click();
  const code = page.getByRole('tabpanel').filter({ hasText: 'const saved = new DraftEditor(' });
  await expect(code).toContainText('An existing draft');
  await expect(code).toContainText('region.show(saved);');
  await page.getByRole('tab', { name: /^Controls/ }).click();
  await page.locator('#control-title').fill('Edited in preview');
  await expect(page.frameLocator('#storybook-preview-iframe').getByRole('heading', { name: 'Edited in preview' })).toBeVisible();
  await page.getByRole('tab', { name: /^Code/ }).click();
  await expect(code).toContainText('Continue editing');
  await expect(code).not.toContainText('Edited in preview');
});
