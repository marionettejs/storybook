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
  await pressWithPointer(page, frame.getByRole('link', { name: 'Try Draft Editor' }));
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

function luminance(rgb) {
  const channels = rgb.match(/\d+/g).slice(0, 3).map(value => Number(value) / 255)
    .map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
  return .2126 * channels[0] + .7152 * channels[1] + .0722 * channels[2];
}

function contrast(foreground, background) {
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0] + .05) / (values[1] + .05);
}

async function colors(button) {
  return button.evaluate(el => {
    const style = getComputedStyle(el);
    return { foreground: style.color, background: style.backgroundColor };
  });
}

async function pressWithPointer(page, button) {
  await page.mouse.move(1, 1);
  const rest = await colors(button);
  await button.hover();
  const hover = await colors(button);
  expect(hover.background).not.toBe(rest.background);
  await page.mouse.down();
  try {
    expect(await button.evaluate(el => el.matches(':active'))).toBe(true);
    const pressed = await colors(button);
    expect(pressed.background).not.toBe(hover.background);
    expect(pressed.background).not.toBe(rest.background);
    for (const { foreground, background } of [rest, hover, pressed]) {
      expect(contrast(foreground, background)).toBeGreaterThanOrEqual(4.5);
    }
  } finally {
    await page.mouse.up();
  }
}

test('both Button variants have distinct pointer, keyboard-focus and disabled states', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [id, label] of [[buttonStory, 'Continue'], ['components-button--secondary', 'Go back']]) {
    await page.goto(`${root}?path=/story/${id}`);
    const frame = page.frameLocator('#storybook-preview-iframe');
    const button = frame.getByRole('button', { name: label });
    const activations = frame.getByRole('status', { name: 'Activations' });
    await expect(activations).toHaveText('0');
    await expect(button).toHaveCSS('transition-duration', '0s');
    await pressWithPointer(page, button);
    await expect(activations).toHaveText('1');

    await page.keyboard.press('Tab');
    await button.focus();
    await expect(button).toHaveCSS('outline-style', 'solid');
    const outline = await button.evaluate(el => getComputedStyle(el).outlineColor);
    expect(contrast(outline, 'rgb(246, 249, 254)')).toBeGreaterThanOrEqual(3);

    await page.getByRole('tab', { name: /^Controls/ }).click();
    await page.locator('label[for=control-disabled]').click();
    await expect(button).toBeDisabled();
    const disabled = await colors(button);
    await button.hover();
    await page.mouse.down();
    try {
      expect(await colors(button)).toEqual(disabled);
    } finally {
      await page.mouse.up();
    }
    await expect(activations).toHaveText('1');
  }
});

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
  await expect(frame.getByRole('status', { name: 'Activations' })).toHaveText('1');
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

test('Draft Editor, Status Notice and Typed Choice respond visibly and emit the expected events', async ({ page }) => {
  const frame = page.frameLocator('#storybook-preview-iframe');

  await page.goto(`${root}?path=/story/${draftStory}`);
  await frame.getByRole('textbox', { name: 'Draft' }).fill('Visible save example');
  await pressWithPointer(page, frame.getByRole('button', { name: 'Save draft' }));
  await expect(frame.locator('[data-save-status]')).toHaveText('Draft save confirmed.');
  await pressWithPointer(page, frame.getByRole('button', { name: 'Send refresh signal' }));
  await expect(frame.getByRole('status', { name: 'Refreshes received' })).toHaveText('1');

  await page.goto(`${root}?path=/story/examples-status-notice--default`);
  await expect(frame.getByText('Information', { exact: true })).toBeVisible();
  const notice = frame.locator('.status-notice');
  const infoBackground = await notice.evaluate(el => getComputedStyle(el).backgroundColor);
  await page.getByRole('radio', { name: 'warning' }).check();
  await expect(frame.getByText('Warning', { exact: true })).toBeVisible();
  expect(await notice.evaluate(el => getComputedStyle(el).backgroundColor)).not.toBe(infoBackground);
  const acknowledge = frame.getByRole('button', { name: 'Acknowledge' });
  await pressWithPointer(page, acknowledge);
  await expect(frame.getByRole('status', { name: 'Acknowledged' })).toHaveText('Yes');
  await expect(acknowledge).toBeDisabled();
  await page.getByRole('tab', { name: /^Actions/ }).click();
  await expect(page.getByRole('treeitem', { name: /onAcknowledge/ })).toBeVisible();

  await page.goto(`${root}?path=/story/${choiceStory}`);
  const count = frame.getByRole('status', { name: 'Selections made here' });
  const select = frame.getByRole('button', { name: 'Select option' });
  await expect(count).toHaveText('0');
  await pressWithPointer(page, select);
  await expect(count).toHaveText('1');
  await expect(frame.getByRole('status', { name: 'Selected items' })).toHaveText('2');
  await page.getByRole('tab', { name: /^Actions/ }).click();
  await expect(page.getByRole('treeitem', { name: /onSelect:.*option/ })).toBeVisible();
  await page.getByRole('tab', { name: /^Controls/ }).click();
  await page.locator('label[for=control-enabled]').click();
  await expect(select).toBeDisabled();
  await expect(count).toHaveText('1');
});

test('Accordion shows pointer states and a keyboard focus ring', async ({ page }) => {
  await page.goto(`${root}?path=/story/${accordionStory}`);
  const frame = page.frameLocator('#storybook-preview-iframe');
  const returns = frame.getByRole('button', { name: 'Returns' });
  const rest = await colors(returns);
  await pressWithPointer(page, returns);
  await page.mouse.move(1, 1);
  await expect(returns).toHaveAttribute('aria-expanded', 'true');
  expect((await colors(returns)).background).not.toBe(rest.background);
  await page.keyboard.press('Tab');
  await returns.focus();
  await expect(returns).toHaveCSS('outline-style', 'solid');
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
    const option = frame.getByRole('button', { name: 'Select option' });
    expect((await option.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await option.tap();
    await expect(frame.getByRole('status', { name: 'Selections made here' })).toHaveText('1');
    await page.goto(`${root}?path=/story/${buttonStory}`);
    const button = frame.getByRole('button', { name: 'Continue' });
    expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await button.tap();
    await expect(frame.getByRole('status', { name: 'Activations' })).toHaveText('1');
    await page.goto(`${root}?path=/story/${accordionStory}`);
    await frame.getByRole('button', { name: 'Returns' }).tap();
    await expect(frame.getByText('Unused items can be returned within 30 days of delivery.')).toBeVisible();
    for (const button of await frame.getByRole('button').all()) {
      expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
    }
    const widths = await frame.locator('body').evaluate(el => [el.scrollWidth, el.clientWidth]);
    expect(widths[0]).toBeLessThanOrEqual(widths[1]);
  });


  test('narrow Docs scroll the controls table, not the page', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 830 });
    const frame = page.frameLocator('#storybook-preview-iframe');
    await page.goto(`${root}?path=/docs/${docsStory}`);
    const table = frame.locator('.docblock-argstable').first();
    await expect(table).toBeVisible();
    const box = table.locator('..');
    const size = await box.evaluate(el => ({
      tableOverflows: el.scrollWidth > el.clientWidth,
      pageOverflows: el.ownerDocument.body.scrollWidth > el.ownerDocument.body.clientWidth,
    }));
    expect(size).toEqual({ tableOverflows: true, pageOverflows: false });
    await box.evaluate(el => { el.scrollLeft = el.scrollWidth; });
    expect(await box.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
  });
});
