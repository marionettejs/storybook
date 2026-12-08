import { expect, test } from '@playwright/test';

const root = '/storybook/';
const draftStory = 'examples-draft-editor--blank';
const noticeStory = 'examples-status-notice--interaction';
const docsStory = 'examples-draft-editor--docs';

test('only curated stories are included in the public artifact', async ({ request }) => {
  const response = await request.get(`${root}index.json`);
  expect(response.ok()).toBe(true);
  const { entries } = await response.json();
  expect(Object.keys(entries)).toEqual(expect.arrayContaining([draftStory, noticeStory, docsStory]));
  expect([...new Set(Object.values(entries).map(({ title }) => title))].sort()).toEqual([
    'Examples/Draft Editor',
    'Examples/Status Notice',
    'Examples/Typed Choice',
  ]);
});

test('the public links render under a project-site prefix', async ({ page }) => {
  const frame = page.frameLocator('#storybook-preview-iframe');
  await page.goto(`${root}?path=/story/${draftStory}`);
  const draft = frame.getByRole('textbox', { name: 'Draft' });
  await draft.fill('A draft from the demo');
  await page.getByRole('tab', { name: /^Controls/ }).click();
  await page.locator('#control-title').fill('Updated title');
  await expect(frame.getByRole('heading', { name: 'Updated title' })).toBeVisible();
  await expect(draft).toHaveValue('A draft from the demo');

  await frame.getByRole('button', { name: 'Save draft' }).click();
  await page.getByRole('tab', { name: /^Actions/ }).click();
  await expect(page.getByRole('treeitem', { name: /onSave:.*A draft from the demo/ })).toBeVisible();

  await page.getByText('Prefilled', { exact: true }).click();
  await expect(draft).toHaveValue('An existing draft');
  await page.getByText('Blank', { exact: true }).click();
  await expect(draft).toHaveValue('');

  await page.goto(`${root}?path=/story/${noticeStory}`);
  await expect(frame.getByRole('heading', { name: 'Ready for review' })).toBeVisible();
  await expect(frame.getByRole('status', { name: 'Acknowledged' })).toHaveText('Yes');

  await page.goto(`${root}?path=/docs/${docsStory}`);
  await expect(frame.getByRole('textbox', { name: 'Draft' }).first()).toBeVisible();
});
