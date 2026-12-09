import { expect, test } from '@playwright/test';

const storyPath = '/?path=/story/examples-draft-editor--blank';
const preview = page => page.frameLocator('#storybook-preview-iframe');

test('Controls update the View and keep its draft; Save reaches Actions', async({ page }) => {
  await page.goto(storyPath);
  const frame = preview(page);
  const draft = frame.getByRole('textbox', { name: 'Draft' });

  await draft.fill('Keep this draft');
  const originalInput = await draft.elementHandle();
  await page.getByRole('tab', { name: /^Controls/ }).click();
  await page.locator('#control-title').fill('Renamed in Controls');
  await expect(frame.getByRole('heading', { name: 'Renamed in Controls' })).toBeVisible();
  await expect(draft).toHaveValue('Keep this draft');
  expect(await originalInput.evaluate(node => node.isConnected)).toBe(true);

  await frame.getByRole('button', { name: 'Save draft' }).click();
  await page.getByRole('tab', { name: /^Actions/ }).click();
  await expect(page.getByRole('treeitem', { name: /onSave:.*Keep this draft/ })).toBeVisible();
});

test('switching stories destroys the old View and releases its Radio subscription', async({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));

  await page.goto('/?path=/story/examples-radio-lifecycle--listening');
  const frame = preview(page);
  const output = frame.getByRole('status', { name: 'Refreshes received' });
  await frame.getByRole('button', { name: 'Send refresh signal' }).click();
  await expect(output).toHaveText('1');
  const retiredOutput = await output.elementHandle();

  await page.getByText('Another Subscriber', { exact: true }).click();
  await expect(output).toHaveText('0');
  expect(await retiredOutput.evaluate(node => node.isConnected)).toBe(false);

  await frame.getByRole('button', { name: 'Send refresh signal' }).click();
  await expect(output).toHaveText('1');
  expect(await retiredOutput.evaluate(node => node.value)).toBe('1');
  expect(errors).toEqual([]);

  await page.getByText('Listening', { exact: true }).click();
  await expect(output).toHaveText('0');
});

test('navigating to Docs retires the canvas story before Docs broadcasts', async ({ page }) => {
  await page.goto('/?path=/story/examples-radio-lifecycle--listening');
  const frame = preview(page);
  const outputs = frame.getByRole('status', { name: 'Refreshes received' });
  const broadcasts = frame.getByRole('button', { name: 'Send refresh signal' });
  await broadcasts.click();
  await expect(outputs).toHaveText('1');
  const retired = await outputs.elementHandle();

  await page.getByText('Docs', { exact: true }).click();
  await expect(page).toHaveURL(/path=\/docs\/examples-radio-lifecycle--docs/);
  await expect(outputs).toHaveCount(3);
  await broadcasts.first().click();
  await expect(outputs).toHaveText(['1', '1', '1']);
  expect(await retired.evaluate(node => node.value)).toBe('1');
});

test('the Docs page keeps simultaneous View instances independent', async({ page }) => {
  await page.goto('/?path=/docs/examples-draft-editor--docs');
  const frame = preview(page);
  const drafts = frame.getByRole('textbox', { name: 'Draft' });
  await expect(drafts).toHaveCount(3);
  await expect(drafts.nth(0)).toHaveValue('');
  await expect(drafts.nth(1)).toHaveValue('');
  await expect(drafts.nth(2)).toHaveValue('An existing draft');

  await drafts.nth(0).fill('Only in the first View');
  await expect(drafts.nth(0)).toHaveValue('Only in the first View');
  await expect(drafts.nth(1)).toHaveValue('');
  await expect(drafts.nth(2)).toHaveValue('An existing draft');
});

for (const [story, phase] of [['create-fails', 'create'], ['render-fails', 'render']]) {
  test(`shows a ${ phase } failure and can switch away from it`, async({ page }) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      window.addEventListener('example:failed-view-destroyed', () => {
        document.documentElement.setAttribute('data-failed-view-destroyed', '');
      });
    });

    await page.goto(`/?path=/story/examples-mount-failure--${ story }`);
    const frame = preview(page);
    await expect(frame.getByRole('alert')).toHaveText(`Could not mount the story: Example ${ phase } failure`);
    if (phase === 'render') {
      await expect(frame.locator('html')).toHaveAttribute('data-failed-view-destroyed', '');
    }

    await page.getByRole('button', { name: 'Expand Draft Editor' }).click();
    await page.getByText('Blank', { exact: true }).click();
    await expect(frame.getByRole('heading', { name: 'New draft' })).toBeVisible();
    await expect(frame.getByRole('alert')).toHaveCount(0);
    expect(errors).toEqual([`Example ${ phase } failure`]);
  });
}

test('retries a failed mount after Controls correct the args', async ({ page }) => {
  await page.goto('/?path=/story/examples-mount-failure--recover-with-controls');
  const frame = preview(page);
  await expect(frame.getByRole('alert')).toHaveText('Could not mount the story: Choose another title');
  await page.locator('#control-title').fill('Corrected title');
  await expect(frame.getByRole('heading', { name: 'Corrected title' })).toBeVisible();
  await expect(frame.getByRole('alert')).toHaveCount(0);
  await page.locator('#control-title').fill('Updated after recovery');
  await expect(frame.getByRole('heading', { name: 'Updated after recovery' })).toBeVisible();
});

test('keeps the draft when a decorator replaces its wrapper on an args update', async ({ page }) => {
  await page.goto('/?path=/story/examples-mount-failure--fresh-wrapper');
  const frame = preview(page);
  const draft = frame.getByRole('textbox', { name: 'Draft' });
  await draft.fill('Do not discard this draft');
  const before = await frame.locator('[data-wrapper]').getAttribute('data-wrapper');
  await page.locator('#control-title').fill('Renamed wrapper');
  await expect(frame.getByRole('heading', { name: 'Renamed wrapper' })).toBeVisible();
  await expect(frame.locator('[data-wrapper]')).not.toHaveAttribute('data-wrapper', before);
  await expect(draft).toHaveValue('Do not discard this draft');
  await frame.getByRole('button', { name: 'Save draft' }).click();
  await expect(frame.getByRole('status', { name: 'Last saved draft' })).toHaveText('Do not discard this draft');
});

test('reports a teardown failure without breaking navigation', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/?path=/story/examples-mount-failure--teardown-fails');
  const frame = preview(page);
  await expect(frame.getByRole('heading', { name: 'Throws on teardown' })).toBeVisible();

  const reported = page.waitForEvent('console', {
    predicate: message => message.type() === 'error' &&
      message.text().includes('Example teardown failure'),
  });
  await page.getByRole('button', { name: 'Expand Draft Editor' }).click();
  await page.getByText('Blank', { exact: true }).click();
  await reported;
  await expect(frame.getByRole('heading', { name: 'New draft' })).toBeVisible();
  expect(errors).toEqual([]);
});
