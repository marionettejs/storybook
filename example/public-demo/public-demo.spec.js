import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { expect, test } from '@playwright/test';

const root = '/storybook/';
const draftStory = 'examples-draft-editor--blank';
const docsStory = 'examples-draft-editor--docs';
const preferencesId = 'examples-notification-preferences';
const preferencesStory = `${preferencesId}--default`;
const overview = 'start-here--docs';
const buttonStory = 'components-button--default';
const accordionStory = 'components-accordion--default';

test('only curated stories are included in the public artifact', async ({ request }) => {
  const response = await request.get(`${root}index.json`);
  expect(response.ok()).toBe(true);
  const { entries } = await response.json();
  expect(Object.keys(entries)).toEqual(expect.arrayContaining([draftStory, docsStory, preferencesStory, overview, buttonStory, accordionStory]));
  expect([...new Set(Object.values(entries).map(({ title }) => title))].sort()).toEqual([
    'Components/Accordion',
    'Components/Button',
    'Integration Examples/Draft Editor',
    'Integration Examples/Notification Preferences',
    'Start here',
  ]);
});

test('the project site opens its introduction and story links leave the Docs iframe', async ({ page }) => {
  await page.goto(root);
  const frame = page.frameLocator('#storybook-preview-iframe');
  await expect(page).toHaveURL(/path=\/docs\/start-here--docs/);
  await expect(frame.getByRole('heading', { name: 'Marionette Storybook' })).toBeVisible();
  await expect(frame.getByRole('heading', { name: 'Configure Marionette once' })).toBeVisible();
  await expect(frame.locator('pre:visible').filter({ hasText: 'setDomApi(HtmlDomApi);' }).first()).toContainText('setStateApi(StateApi);');
  await pressWithPointer(page, frame.getByRole('link', { name: 'Try Notification Preferences' }));
  await expect(page).toHaveURL(/path=\/story\/examples-notification-preferences--default/);
  await expect(frame.getByRole('checkbox', { name: 'Include a short summary' })).toBeVisible();
});

async function expectSystemToolbar(page) {
  await expect(page.getByRole('combobox', { name: 'Theme' })).toHaveCount(0);
  await expect(page.getByRole('switch', { name: 'Outline tool' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Preview background' })).toHaveCount(0);
  await expect(page.getByRole('switch', { name: /grid/i })).toHaveCount(0);
}

test('the branded manager follows system appearance without a theme override', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto(root);
  await expect(page.getByText('Marionette Storybook', { exact: true })).toBeVisible();
  await expectSystemToolbar(page);

  const body = page.locator('body');
  const lightBackground = await body.evaluate(el => getComputedStyle(el).backgroundColor);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(body).not.toHaveCSS('background-color', lightBackground);

  await page.goto(`${root}?path=/story/${buttonStory}`);
  await expect(body).not.toHaveCSS('background-color', lightBackground);
  const frame = page.frameLocator('#storybook-preview-iframe');
  const button = frame.getByRole('button', { name: 'Continue' });
  await pressWithPointer(page, button);
  await expectSystemToolbar(page);
  await frame.getByRole('heading', { name: 'Button preview' }).click();
  await page.keyboard.press('Tab');
  await expect(button).toBeFocused();
  await expect(button).toHaveCSS('outline-style', 'solid');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(body).toHaveCSS('background-color', lightBackground);
});

test('Docs keeps independent drafts through Controls and system appearance changes', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto(`${root}?path=/docs/${docsStory}`);
  const frame = page.frameLocator('#storybook-preview-iframe');
  const drafts = frame.getByRole('textbox', { name: 'Draft' });
  await expect(drafts).toHaveCount(3);
  await expectSystemToolbar(page);
  const first = drafts.first();
  const original = await first.elementHandle();
  await first.fill('Saved once');
  await frame.getByRole('button', { name: 'Save draft' }).first().click();
  await first.fill('Still editing');
  await drafts.nth(1).fill('Another draft');
  await frame.locator('.docblock-argstable textarea[name="title"]').fill('Changed in Docs');
  await expect(frame.getByRole('heading', { name: 'Changed in Docs' })).toBeVisible();
  const body = page.locator('body');
  const light = await body.evaluate(el => getComputedStyle(el).backgroundColor);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(body).not.toHaveCSS('background-color', light);
  await expect(first).toHaveValue('Still editing');
  expect(await original.evaluate(el => el.isConnected)).toBe(true);
  await frame.getByRole('button', { name: 'Restore last saved' }).first().press('Enter');
  await expect(first).toHaveValue('Saved once');
  await expect(first).toBeFocused();
  await expect(drafts.nth(1)).toHaveValue('Another draft');
  await expect(drafts.nth(2)).toHaveValue('An existing draft');
  await expect(frame.getByRole('status', { name: 'Last saved draft' }))
    .toHaveText(['Saved once', 'Nothing saved yet.', 'An existing draft']);
});

test('setup and example source navigate out of the preview iframe', async ({ page }) => {
  for (const [label, url] of [
    ['Install & setup', 'https://github.com/marionettejs/storybook/blob/main/docs/getting-started.md'],
    ['Example source', 'https://github.com/marionettejs/storybook/tree/main/example/public-demo'],
    ['Draft Editor source', 'https://github.com/marionettejs/storybook/blob/main/example/draft-editor.js'],
  ]) {
    await page.route(url, route => route.fulfill({ body: 'Public GitHub destination' }));
    await page.goto(root);
    await page.frameLocator('#storybook-preview-iframe').getByRole('link', { name: label }).click();
    await expect(page).toHaveURL(url);
    await page.unroute(url);
  }
});

test('Draft Controls, Save action and Docs navigation work under the project prefix', async ({ page }) => {
  const frame = page.frameLocator('#storybook-preview-iframe');
  await page.goto(`${root}?path=/story/${draftStory}`);
  const draft = frame.getByRole('textbox', { name: 'Draft' });
  await draft.fill('A draft from the demo');
  const preview = await draft.evaluate(input => input.ownerDocument.location.pathname);
  expect(preview).toBe(`${root}iframe.html`);
  await page.getByRole('tab', { name: /^Controls/ }).click();
  await page.locator('#control-title').fill('Updated title');
  await expect(frame.getByRole('heading', { name: 'Updated title' })).toBeVisible();
  await expect(draft).toHaveValue('A draft from the demo');

  const saveStatus = frame.getByRole('status', { name: 'Last saved draft' });
  await frame.getByRole('button', { name: 'Save draft' }).click();
  await expect(saveStatus).toHaveText('A draft from the demo');
  await page.getByRole('tab', { name: /^Actions/ }).click();
  await expect(page.getByRole('treeitem', { name: /onSave:.*A draft from the demo/ })).toBeVisible();

  await page.getByText('Prefilled', { exact: true }).click();
  await expect(draft).toHaveValue('An existing draft');
  await expect(saveStatus).toHaveText('An existing draft');
  await page.getByText('Blank', { exact: true }).click();
  await expect(draft).toHaveValue('');
  await expect(saveStatus).toHaveText('Nothing saved yet.');

  await page.getByText('Docs', { exact: true }).click();
  await expect(page).toHaveURL(url => url.pathname === root && url.searchParams.get('path') === `/docs/${docsStory}`);
  await expect(frame.getByRole('textbox', { name: 'Draft' }).first()).toBeVisible();
});

// Docs and the manager copy in different frames. Capture the actual button payloads
// without reading or writing the machine's clipboard.
async function captureCopies(page) {
  const copies = [];
  await page.exposeFunction('recordCopy', text => { copies.push(text); });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: text => window.recordCopy(text) },
    });
  });
  return async button => {
    await button.click();
    await expect.poll(() => copies.length).toBe(1);
    return copies.shift();
  };
}

async function runConsumer(page, dir, files, entry) {
  // A fresh folder for each example. Only npm dependencies resolve from above it.
  await mkdir(dir, { recursive: true });
  for (const [name, code] of Object.entries(files)) await writeFile(join(dir, name), code);
  const { build } = await import('vite');
  const [output] = await build({
    root: dir,
    configFile: false,
    publicDir: false,
    logLevel: 'silent',
    build: { write: false, lib: { entry: join(dir, entry), formats: ['iife'], name: 'Example' } },
  });
  await page.goto('about:blank');
  await page.setContent('<div id="app"></div>');
  await page.addScriptTag({ content: output.output.find(item => item.type === 'chunk').code });
}

for (const [story, filename, declaration, wiring, related] of [
  [draftStory, 'draft-editor.js', 'const DraftEditor = View.extend', 'region.show(view);', ['demo-text.js', 'const TextHeading']],
  [buttonStory, 'button.js', 'const ButtonView = View.extend', 'region.show(button);', ['button-preview.js', 'const ButtonPreview']],
  [accordionStory, 'accordion.js', 'const AccordionView = View.extend', 'region.show(accordion);', ['demo-text.js', 'const TextHeading']],
  [preferencesStory, 'notification-preferences.ts', 'class NotificationPreferences extends View', 'region.show(preferences);'],
]) {
  test(`${filename} builds and runs from the displayed View and mount instructions`, async ({ page }, testInfo) => {
    const copy = await captureCopies(page);
    const frame = page.frameLocator('#storybook-preview-iframe');
    const copyBlock = text => copy(frame.locator('pre:visible').filter({ hasText: text }).first()
      .getByRole('button', { name: 'Copy', exact: true }));
    await page.goto(root);
    const files = { 'setup.js': await copyBlock('setStateApi(StateApi);') };
    const docs = story.replace(/--[^-]+$/, '--docs');
    await page.goto(`${root}?path=/docs/${docs}`);
    await expect(frame.getByRole('heading', { name: 'Mount the View' })).toBeVisible();
    await expect(frame.getByText(filename, { exact: true }).first()).toBeVisible();
    const entry = filename.endsWith('.ts') ? 'main.ts' : 'main.js';
    files[entry] = await copyBlock(wiring);

    await frame.getByRole('switch', { name: /Show code/i }).first().click();
    const implementation = frame.locator('pre:visible').filter({ hasText: declaration }).first();
    await expect(implementation).toBeVisible();
    await expect(implementation).toContainText('template');
    await expect(implementation).toContainText("from '@mnjs/html'");
    await expect(implementation).not.toContainText('textContent');
    await expect(implementation).not.toContainText('innerHTML');
    await expect(implementation).not.toContainText('setDomApi');
    await expect(implementation).not.toContainText('setDataApi');
    await expect(implementation).not.toContainText('setStateApi');
    files[filename] = await copy(frame.getByRole('button', { name: 'Copy code', exact: true }).first());
    expect(files[filename].trim()).toBe((await implementation.innerText()).trim());
    if (related) {
      const [helperName, helperDeclaration] = related;
      await expect(frame.locator('h3').filter({ hasText: helperName })).toBeVisible();
      await expect(implementation).not.toContainText(helperDeclaration);
      files[helperName] = await copyBlock(helperDeclaration);
    }
    if (story !== buttonStory) {
      await expect(implementation).toContainText('createState(');
      await expect(implementation).toContainText('stateEvents:');
    }

    await page.goto(`${root}?path=/story/${story}`);
    await page.getByRole('tab', { name: 'Code', exact: true }).click();
    await expect(page.getByRole('tabpanel')).toContainText(declaration);

    await runConsumer(page, testInfo.outputPath('consumer'), files, entry);
    if (story === accordionStory) {
      await page.getByRole('button', { name: 'Returns' }).press('Enter');
      await expect(page.getByRole('button', { name: 'Shipping' })).toHaveAttribute('aria-expanded', 'false');
      await expect(page.getByText(/Unused items can be returned/)).toBeVisible();
    } else if (story === draftStory) {
      const draft = page.getByRole('textbox', { name: 'Draft' });
      await draft.fill('Saved');
      await page.getByRole('button', { name: 'Save draft' }).click();
      await draft.fill('Changed');
      await page.getByRole('button', { name: 'Restore last saved' }).click();
      await expect(draft).toHaveValue('Saved');
    } else if (story === preferencesStory) {
      await page.getByRole('checkbox').check();
      await expect(page.getByRole('status')).toContainText('Includes a short summary.');
    } else {
      const pressed = page.waitForEvent('console', message => message.text() === 'Button pressed');
      await page.getByRole('button', { name: 'Continue' }).press('Space');
      await pressed;
    }
  });
}

test('text Controls render as literal copy and do not replace the native button or draft', async ({ page }) => {
  const frame = page.frameLocator('#storybook-preview-iframe');
  const label = 'A <strong>literal</strong> & safe label';
  await page.goto(`${root}?path=/story/${buttonStory}`);
  const button = frame.getByRole('button', { name: 'Continue' });
  await button.press('Space');
  await expect(button).toBeFocused();
  const oldButton = await button.elementHandle();
  // Update the manager's Control without moving focus away from the canvas.
  await page.locator('#control-label').evaluate((input, next) => {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value').set.call(input, next);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }, label);
  await expect(frame.getByRole('button', { name: label })).toBeFocused();
  expect(await oldButton.evaluate(node => node.isConnected && !node.querySelector('strong'))).toBe(true);

  await page.goto(`${root}?path=/story/${draftStory}`);
  const draft = frame.getByRole('textbox', { name: 'Draft' });
  await draft.fill('Keep this draft');
  const oldDraft = await draft.elementHandle();
  await page.locator('#control-title').fill(label);
  await expect(frame.getByRole('heading', { name: label })).toBeVisible();
  await expect(draft).toHaveValue('Keep this draft');
  expect(await oldDraft.evaluate(node => node.isConnected)).toBe(true);
});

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
    await expect(button).toHaveCSS('transition-duration', '0s');
    await pressWithPointer(page, button);

    await expect(button).not.toHaveCSS('outline-style', 'solid');
    await frame.getByRole('heading', { name: 'Button preview' }).click();
    await page.keyboard.press('Tab');
    await expect(button).toBeFocused();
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

  const focusedRowButton = await returns.elementHandle();
  await returns.press('Enter');
  await expect(returns).toHaveAttribute('aria-expanded', 'true');
  await expect(shippingPanel).toBeHidden();
  await expect(returnsPanel).toBeVisible();
  await expect(returns).toBeFocused();
  expect(await focusedRowButton.evaluate(el => el.ownerDocument.activeElement === el)).toBe(true);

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

test('Draft Editor shows the saved snapshot separately and retains caret with title changes', async ({ page }) => {
  const frame = page.frameLocator('#storybook-preview-iframe');
  await page.goto(`${root}?path=/story/${draftStory}`);
  const draft = frame.getByRole('textbox', { name: 'Draft' });
  const snapshot = frame.getByRole('status', { name: 'Last saved draft' });
  await expect(snapshot).toHaveText('Nothing saved yet.');
  const restore = frame.getByRole('button', { name: 'Restore last saved' });
  await expect(restore).toBeDisabled();
  await draft.fill('The <strong>saved</strong> version');
  await expect(restore).toBeDisabled();
  await pressWithPointer(page, frame.getByRole('button', { name: 'Save draft' }));
  await expect(snapshot).toHaveText('The <strong>saved</strong> version');
  await expect(snapshot.locator('strong')).toHaveCount(0);
  const originalDraft = await draft.elementHandle();
  const originalSnapshot = await snapshot.elementHandle();
  await draft.fill('Still editing');
  await draft.evaluate(input => input.setSelectionRange(2, 7));
  await page.locator('#control-title').evaluate(input => {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value').set.call(input, 'New title');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await expect(frame.getByRole('heading', { name: 'New title' })).toBeVisible();
  await expect(draft).toHaveValue('Still editing');
  await expect(draft).toBeFocused();
  expect(await originalDraft.evaluate(input => [input.isConnected, input.selectionStart, input.selectionEnd])).toEqual([true, 2, 7]);
  await expect(snapshot).toHaveText('The <strong>saved</strong> version');
  await frame.getByRole('button', { name: 'Save draft' }).click();
  await expect(snapshot).toHaveText('Still editing');
  expect(await originalSnapshot.evaluate(node => node.isConnected)).toBe(true);
  await expect(restore).toBeDisabled();
});

test('the first save in a blank draft enables restore after the next edit', async ({ page }) => {
  const frame = page.frameLocator('#storybook-preview-iframe');
  await page.goto(`${root}?path=/story/${draftStory}`);
  const draft = frame.getByRole('textbox', { name: 'Draft' });
  const saved = frame.getByRole('status', { name: 'Last saved draft' });
  const save = frame.getByRole('button', { name: 'Save draft' });
  const restore = frame.getByRole('button', { name: 'Restore last saved' });

  await expect(draft).toHaveValue('');
  await expect(saved).toHaveText('Nothing saved yet.');
  await draft.pressSequentially('My first draft');
  await expect(restore).toBeDisabled();
  await save.click();
  await expect(saved).toHaveText('My first draft');
  await expect(restore).toBeDisabled();

  await draft.press('End');
  await draft.pressSequentially(' with changes');
  await expect(draft).toHaveValue('My first draft with changes');
  await expect(restore).toBeEnabled();
  await restore.press('Enter');
  await expect(draft).toHaveValue('My first draft');
  await expect(draft).toBeFocused();
  await expect(saved).toHaveText('My first draft');
  await expect(restore).toBeDisabled();

  await page.getByRole('tab', { name: /^Actions/ }).click();
  await expect(page.getByRole('treeitem', { name: /onSave:/ })).toHaveCount(1);
});

test('restore returns to the prefilled or most recently saved text without saving', async ({ page }) => {
  const frame = page.frameLocator('#storybook-preview-iframe');
  await page.goto(`${root}?path=/story/examples-draft-editor--prefilled`);
  const draft = frame.getByRole('textbox', { name: 'Draft' });
  const snapshot = frame.getByRole('status', { name: 'Last saved draft' });
  const restore = frame.getByRole('button', { name: 'Restore last saved' });
  const save = frame.getByRole('button', { name: 'Save draft' });

  await expect(draft).toHaveValue('An existing draft');
  await expect(snapshot).toHaveText('An existing draft');
  await expect(restore).toBeDisabled();
  await draft.fill('Edit before saving');
  await expect(restore).toBeEnabled();
  await restore.press('Space');
  await expect(draft).toHaveValue('An existing draft');
  await expect(draft).toBeFocused();
  await expect(snapshot).toHaveText('An existing draft');
  await page.getByRole('tab', { name: /^Actions/ }).click();
  const saves = page.getByRole('treeitem', { name: /onSave:/ });
  await expect(saves).toHaveCount(0);

  const literal = 'A <b>literal</b> draft';
  await draft.fill(literal);
  await save.click();
  await expect(snapshot).toHaveText(literal);
  await expect(snapshot.locator('b')).toHaveCount(0);
  await expect(saves).toHaveCount(1);
  await draft.fill('A newer unsaved change');
  await restore.click();
  await expect(draft).toHaveValue(literal);
  await expect(snapshot).toHaveText(literal);
  await expect(restore).toBeDisabled();
  await expect(saves).toHaveCount(1);
});

test('Notification Preferences renders inferred controls and preserves a local checkbox', async ({ page, request }) => {
  const response = await request.get(`${root}services/core/docgen/${preferencesId}.json`);
  expect(response.ok()).toBe(true);
  const { components } = await response.json();
  const { argTypes } = components[preferencesId];
  expect(argTypes.enabled.type.name).toBe('boolean');
  expect(argTypes.channel.type).toMatchObject({ name: 'enum', value: ['email', 'in-app'] });
  expect(argTypes.frequency.type).toMatchObject({ name: 'enum', value: ['daily', 'weekly'] });

  await page.goto(`${root}?path=/story/${preferencesStory}`);
  const frame = page.frameLocator('#storybook-preview-iframe');
  const preview = frame.getByRole('status', { name: 'Delivery preview' });
  const summary = frame.getByRole('checkbox', { name: 'Include a short summary' });
  await expect(preview).toHaveText('A weekly email would arrive in your inbox. No summary included.');
  await summary.press('Space');
  await expect(summary).toBeChecked();
  await expect(summary).toBeFocused();
  await expect(preview).toContainText('Includes a short summary.');
  const originalSummary = await summary.elementHandle();
  const originalPreview = await preview.elementHandle();

  // Change the manager's Controls without moving focus in the preview.
  await page.getByRole('radio', { name: 'in-app', exact: true }).evaluate(input => input.click());
  await page.getByRole('radio', { name: 'daily', exact: true }).evaluate(input => input.click());
  await expect(preview).toHaveText('A daily notification would appear in your in-app inbox. Includes a short summary.');
  await expect(frame.getByText('In-app inbox', { exact: true })).toBeVisible();
  await expect(frame.getByText('Daily', { exact: true })).toBeVisible();
  await expect(summary).toBeChecked();
  expect(await originalSummary.evaluate(input => input.isConnected && input.ownerDocument.activeElement === input)).toBe(true);
  expect(await originalPreview.evaluate(node => node === node.ownerDocument.querySelector('.preferences-message [role=status]'))).toBe(true);

  const enabled = page.locator('label[for=control-enabled]');
  await enabled.click();
  await expect(preview).toContainText('Notifications are paused.');
  await expect(frame.getByText('Paused', { exact: true })).toBeVisible();
  await expect(summary).toBeDisabled();
  await enabled.click();
  await expect(frame.getByText('Enabled', { exact: true })).toBeVisible();
  await expect(summary).toBeEnabled();
  await expect(summary).toBeChecked();
  expect(await originalSummary.evaluate(input => input.isConnected)).toBe(true);
  expect(await originalPreview.evaluate(node => node === node.ownerDocument.querySelector('.preferences-message [role=status]'))).toBe(true);
  await page.getByRole('tab', { name: /^Actions/ }).click();
  await expect(page.getByRole('treeitem', { name: /onSummaryChange:.*true/ })).toBeVisible();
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
  await expect(returns).not.toHaveCSS('outline-style', 'solid');
  await frame.getByRole('heading', { name: 'Delivery & returns' }).click();
  await page.keyboard.press('Tab');
  await expect(frame.getByRole('button', { name: 'Shipping' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(returns).toBeFocused();
  await expect(returns).toHaveCSS('outline-style', 'solid');
});

test.describe('mobile', () => {
  test.use({ hasTouch: true, isMobile: true });

  test('the welcome page and sample Views fit a 375px touch viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 830 });
    const frame = page.frameLocator('#storybook-preview-iframe');
    await page.goto(root);
    await frame.getByRole('link', { name: 'Try Notification Preferences' }).tap();

    await expect(frame.getByRole('checkbox', { name: 'Include a short summary' })).toBeVisible();
    await page.goto(`${root}?path=/story/${draftStory}`);
    const draft = frame.getByRole('textbox', { name: 'Draft' });
    await draft.fill('Draft on a phone');
    await page.getByRole('button', { name: 'Open addon panel' }).tap();
    await page.locator('#control-title').fill('Edited on a phone');
    await page.getByRole('button', { name: 'Close addon panel' }).tap();
    await expect(frame.getByRole('heading', { name: 'Edited on a phone' })).toBeVisible();
    await expect(draft).toHaveValue('Draft on a phone');
    const saveStatus = frame.getByRole('status', { name: 'Last saved draft' });
    await frame.getByRole('button', { name: 'Save draft' }).tap();
    await expect(saveStatus).toHaveText('Draft on a phone');
    await draft.fill('Edited after saving');
    await expect(saveStatus).toHaveText('Draft on a phone');
    await frame.getByRole('button', { name: 'Restore last saved' }).tap();
    await expect(draft).toHaveValue('Draft on a phone');
    await expect(saveStatus).toHaveText('Draft on a phone');
    await page.goto(`${root}?path=/story/${preferencesStory}`);
    const summary = frame.getByRole('checkbox', { name: 'Include a short summary' });
    const summaryLabel = frame.locator('.preferences-summary');
    expect((await summaryLabel.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await summaryLabel.tap();
    await expect(summary).toBeChecked();
    await expect(frame.getByRole('status', { name: 'Delivery preview' })).toContainText('Includes a short summary.');
    await page.getByRole('button', { name: 'Open addon panel' }).tap();
    await page.getByRole('radio', { name: 'in-app', exact: true }).check();
    await page.getByRole('button', { name: 'Close addon panel' }).tap();
    await expect(summary).toBeChecked();
    await expect(frame.getByRole('status', { name: 'Delivery preview' })).toContainText('in-app inbox');

    await page.goto(`${root}?path=/story/${buttonStory}`);
    const button = frame.getByRole('button', { name: 'Continue' });
    expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await button.tap();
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
