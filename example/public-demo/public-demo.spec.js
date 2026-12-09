import { expect, test } from '@playwright/test';

const root = '/storybook/';
const draftStory = 'examples-draft-editor--blank';
const noticeStory = 'examples-status-notice--interaction';
const docsStory = 'examples-draft-editor--docs';
const choiceStory = 'examples-typed-choice--default';
const overview = 'start-here--docs';
const buttonStory = 'components-button--default';
const accordionStory = 'components-accordion--default';

test('only curated stories are included in the public artifact', async ({ request }) => {
  const response = await request.get(`${root}index.json`);
  expect(response.ok()).toBe(true);
  const { entries } = await response.json();
  expect(Object.keys(entries)).toEqual(expect.arrayContaining([draftStory, noticeStory, docsStory, choiceStory, overview, buttonStory, accordionStory]));
  expect([...new Set(Object.values(entries).map(({ title }) => title))].sort()).toEqual([
    'Components/Accordion',
    'Components/Button',
    'Integration Examples/Draft Editor',
    'Integration Examples/Status Notice',
    'Integration Examples/Typed Choice',
    'Start here',
  ]);
});

test('the project site opens its introduction and story links leave the Docs iframe', async ({ page }) => {
  await page.goto(root);
  const frame = page.frameLocator('#storybook-preview-iframe');
  await expect(page).toHaveURL(/path=\/docs\/start-here--docs/);
  await expect(frame.getByRole('heading', { name: 'Marionette Storybook' })).toBeVisible();
  await frame.getByRole('link', { name: 'Try Draft Editor' }).click();
  await expect(page).toHaveURL(/path=\/story\/examples-draft-editor--blank/);
  await expect(frame.getByRole('textbox', { name: 'Draft' })).toBeVisible();
});

test('setup and example source navigate out of the preview iframe', async ({ page }) => {
  for (const [label, url] of [
    ['Install & setup', 'https://github.com/marionettejs/storybook/blob/main/docs/getting-started.md'],
    ['Example source', 'https://github.com/marionettejs/storybook/tree/main/example'],
  ]) {
    await page.route(url, route => route.fulfill({ body: 'Public GitHub destination' }));
    await page.goto(root);
    await page.frameLocator('#storybook-preview-iframe').getByRole('link', { name: label }).click();
    await expect(page).toHaveURL(url);
    await page.unroute(url);
  }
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

  const saveStatus = frame.locator('.draft-editor [role=status]');
  await frame.getByRole('button', { name: 'Save draft' }).click();
  await expect(saveStatus).toHaveText('Draft save confirmed.');
  await page.getByRole('tab', { name: /^Actions/ }).click();
  await expect(page.getByRole('treeitem', { name: /onSave:.*A draft from the demo/ })).toBeVisible();

  await page.getByText('Prefilled', { exact: true }).click();
  await expect(draft).toHaveValue('An existing draft');
  await page.getByText('Blank', { exact: true }).click();
  await expect(draft).toHaveValue('');
  await expect(saveStatus).toBeEmpty();

  await page.goto(`${root}?path=/story/${noticeStory}`);
  await expect(frame.getByRole('heading', { name: 'Ready for review' })).toBeVisible();
  await expect(frame.getByRole('status', { name: 'Acknowledged' })).toHaveText('Yes');

  await page.goto(`${root}?path=/docs/${docsStory}`);
  await expect(frame.getByRole('textbox', { name: 'Draft' }).first()).toBeVisible();
});

for (const [story, ctor, event] of [
  [draftStory, 'DraftEditor', "view.on('save'"],
  [noticeStory, 'StatusNotice', "view.on('acknowledge'"],
  [choiceStory, 'ChoicePanel', 'onSelect:'],
  [buttonStory, 'ButtonView', "button.on('press'"],
  [accordionStory, 'AccordionView', "accordion.on('toggle'"],
]) {
  test(`${ctor} shows runnable usage instead of adapter internals`, async ({ page }) => {
    await page.goto(`${root}?path=/story/${story}`);
    await page.getByRole('tab', { name: 'Code', exact: true }).click();
    const panel = page.getByRole('tabpanel');
    await expect(panel).toContainText(`new ${ctor}(`);
    await expect(panel).toContainText('new Region(');
    await expect(panel).toContainText(event);
  });
}

test('Button responds to Controls and emits a native keyboard press', async ({ page }) => {
  await page.goto(`${root}?path=/story/${buttonStory}`);
  const frame = page.frameLocator('#storybook-preview-iframe');
  const button = frame.getByRole('button', { name: 'Continue' });
  await page.getByRole('tab', { name: /^Controls/ }).click();
  await page.getByRole('radio', { name: 'secondary', exact: true }).check();
  await page.getByRole('radio', { name: 'compact', exact: true }).check();
  await expect(button).toHaveAttribute('data-variant', 'secondary');
  await expect(button).toHaveAttribute('data-size', 'compact');

  await button.press('Space');
  await page.getByRole('tab', { name: /^Actions/ }).click();
  await expect(page.getByRole('treeitem', { name: /onPress/ })).toBeVisible();

  await page.goto(`${root}?path=/story/components-button--disabled`);
  await expect(button).toBeDisabled();
});

test('Accordion uses native Enter and Space, keeps panel state on Controls updates, and logs toggles', async ({ page }) => {
  await page.goto(`${root}?path=/story/${accordionStory}`);
  const frame = page.frameLocator('#storybook-preview-iframe');
  const shipping = frame.getByRole('button', { name: 'Shipping' });
  const returns = frame.getByRole('button', { name: 'Returns' });
  await expect(shipping).toHaveAttribute('aria-expanded', 'true');
  await expect(returns).toHaveAttribute('aria-expanded', 'false');

  const shippingPanel = frame.getByText('Orders ship in two business days.', { exact: false });
  const returnsPanel = frame.getByText('Unused items can be returned within 30 days of delivery.');
  await expect(shippingPanel).toBeVisible();
  await expect(returnsPanel).toBeHidden();
  await expect(shippingPanel.locator('..')).toHaveAttribute('id', await shipping.getAttribute('aria-controls'));
  await expect(returnsPanel.locator('..')).toHaveAttribute('id', await returns.getAttribute('aria-controls'));

  await returns.press('Enter');
  await expect(returns).toHaveAttribute('aria-expanded', 'true');
  await expect(shippingPanel).toBeHidden();
  await expect(returnsPanel).toBeVisible();
  await expect(returns).toBeFocused();

  await page.getByRole('tab', { name: /^Controls/ }).click();
  await page.locator('#control-heading').fill('Order information');
  await expect(frame.getByRole('heading', { name: 'Order information' })).toBeVisible();
  await expect(returnsPanel).toBeVisible();

  await returns.press('Space');
  await expect(returnsPanel).toBeHidden();
  await expect(returns).toHaveAttribute('aria-expanded', 'false');
  await page.getByRole('tab', { name: /^Actions/ }).click();
  await expect(page.getByRole('treeitem', { name: /onToggle/ }).first()).toBeVisible();

  const oldReturns = await returns.elementHandle();
  await page.getByText('Collapsed', { exact: true }).click();
  await expect(returns).toHaveAttribute('aria-expanded', 'false');
  expect(await oldReturns.evaluate(node => node.isConnected)).toBe(false);
});

test.describe('mobile', () => {
  test.use({ hasTouch: true, isMobile: true });

  test('the welcome page and sample Views fit a 375px touch viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 830 });
    const frame = page.frameLocator('#storybook-preview-iframe');
    await page.goto(root);
    await frame.getByRole('link', { name: 'Try Draft Editor' }).tap();

    const draft = frame.getByRole('textbox', { name: 'Draft' });
    await draft.fill('Draft on a phone');
    await page.getByRole('button', { name: 'Open addon panel' }).tap();
    await page.locator('#control-title').fill('Edited on a phone');
    await page.getByRole('button', { name: 'Close addon panel' }).tap();
    await expect(frame.getByRole('heading', { name: 'Edited on a phone' })).toBeVisible();
    await expect(draft).toHaveValue('Draft on a phone');
    const saveStatus = frame.locator('.draft-editor [role=status]');
    await frame.getByRole('button', { name: 'Save draft' }).tap();
    await expect(saveStatus).toHaveText('Draft save confirmed.');
    await draft.fill('Edited after saving');
    await expect(saveStatus).toBeEmpty();

    await page.goto(`${root}?path=/story/${noticeStory}`);
    await expect(frame.getByRole('status', { name: 'Acknowledged' })).toHaveText('Yes');
    await page.goto(`${root}?path=/story/${choiceStory}`);
    await expect(frame.getByRole('status', { name: 'Selected items' })).toHaveText('2');
    await frame.getByRole('button', { name: 'Select option' }).tap();
    await page.goto(`${root}?path=/story/${buttonStory}`);
    await frame.getByRole('button', { name: 'Continue' }).tap();
    await page.goto(`${root}?path=/story/${accordionStory}`);
    await frame.getByRole('button', { name: 'Returns' }).tap();
    await expect(frame.getByText('Unused items can be returned within 30 days of delivery.')).toBeVisible();
    const widths = await frame.locator('body').evaluate(el => [el.scrollWidth, el.clientWidth]);
    expect(widths[0]).toBeLessThanOrEqual(widths[1]);
  });
});
