import { expect, test } from '@playwright/test';

const preview = page => page.frameLocator('#storybook-preview-iframe');

test('reuses the host registered by the alpha package', async({ page }) => {
  await page.addInitScript(() => {
    const tag = 'marionette-vite-storybook-host';
    const alphaType = Symbol.for('storybook-framework-marionette-vite.host');
    customElements.define(tag, class extends HTMLElement {
      static [alphaType] = true;

      connectedCallback() {
        this.mountStory?.();
      }

      disconnectedCallback() {
        queueMicrotask(() => {
          if (!this.isConnected) {this.unmountStory?.();}
        });
      }
    });
  });

  await page.goto('/?path=/story/examples-draft-editor--blank');
  const frame = preview(page);
  const draft = frame.getByRole('textbox', { name: 'Draft' });
  await expect(draft).toBeVisible();
  await draft.fill('Existing preview');
  await page.getByRole('tab', { name: /^Controls/ }).click();
  await page.locator('#control-title').fill('After upgrade');
  await expect(frame.getByRole('heading', { name: 'After upgrade' })).toBeVisible();
  await expect(draft).toHaveValue('Existing preview');
});

test('URL args, Controls and Storybook toolbar tools preserve a CSF3 draft', async({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/?path=/story/examples-draft-editor--blank&args=title:From+URL');
  const frame = preview(page);
  await expect(frame.getByRole('heading', { name: 'From URL' })).toBeVisible();
  const draft = frame.getByRole('textbox', { name: 'Draft' });
  await draft.fill('Typed work');
  const field = await draft.elementHandle();
  await page.getByRole('tab', { name: /^Controls/ }).click();
  const title = page.locator('#control-title');
  await title.fill('After Controls');
  await page.getByRole('switch', { name: 'Outline tool' }).click();
  await expect(draft).toHaveCSS('outline-style', 'solid');
  await expect(draft).toHaveValue('Typed work');
  await page.getByRole('button', { name: 'Preview background' }).click();
  await page.getByRole('option', { name: 'dark', exact: true }).click();
  await expect(frame.locator('body')).toHaveCSS('background-color', 'rgb(51, 51, 51)');
  await title.fill('After toolbar');
  await expect(frame.getByRole('heading', { name: 'After toolbar' })).toBeVisible();
  expect(await field.evaluate(node => node.isConnected)).toBe(true);

  await page.getByRole('button', { name: 'Reload story' }).click();
  await expect(draft).toHaveValue('');
  await expect(frame.getByRole('heading', { name: 'After toolbar' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('CSF4 typed Controls update a decorated view in place', async({ page }) => {
  await page.goto('/?path=/story/examples-status-notice--default');
  const frame = preview(page);
  await expect(frame.getByText('Example workspace', { exact: true })).toBeVisible();
  const status = frame.getByRole('status', { name: 'Acknowledged' });
  await frame.getByRole('button', { name: 'Acknowledge' }).click();
  await expect(status).toHaveText('Yes');
  await page.getByRole('tab', { name: /^Controls/ }).click();
  const controls = page.getByRole('tabpanel').filter({ has: page.locator('#control-title') });
  await expect(controls.getByText('pending', { exact: true })).toBeVisible();
  await expect(controls.getByText('concat', { exact: true })).toHaveCount(0);
  await expect(controls.getByText(/^__@iterator/)).toHaveCount(0);
  await page.locator('#control-title').fill('New queue');
  await expect(frame.getByRole('heading', { name: 'New queue' })).toBeVisible();
  await expect(status).toHaveText('Yes');
});

test('CSF4 play runs in the browser and executes its Action', async({ page }) => {
  await page.goto('/?path=/story/examples-status-notice--interaction');
  const frame = preview(page);
  await expect(frame.getByRole('status', { name: 'Acknowledged' })).toHaveText('Yes');
  await page.getByRole('tab', { name: /^Actions/ }).click();
  await expect(page.getByRole('treeitem', { name: /onAcknowledge/ })).toBeVisible();
});

test('play assertions follow customized args on shared story links', async ({ page }) => {
  const frame = preview(page);
  await page.goto('/?path=/story/examples-typed-choice--default&args=selected:7');
  await expect(frame.getByRole('status', { name: 'Selected items' })).toHaveText('7');
  await page.getByRole('tab', { name: /^Interactions/ }).click();
  await expect(page.getByRole('tabpanel').getByText(/^pass$/i)).toBeVisible();
  const count = frame.getByRole('status', { name: 'Selections made here' });
  await expect(count).toHaveText('0');
  await frame.getByRole('button', { name: 'Select option' }).click();
  await expect(count).toHaveText('1');
  await page.getByRole('tab', { name: /^Actions/ }).click();
  await expect(page.getByRole('treeitem', { name: /onSelect:.*option/ })).toBeVisible();

  await page.goto('/?path=/story/examples-status-notice--interaction&args=allowAcknowledge:false');
  await expect(frame.getByRole('button', { name: 'Acknowledge' })).toBeDisabled();
  await page.getByRole('tab', { name: /^Interactions/ }).click();
  await expect(page.getByRole('tabpanel').getByText(/^pass$/i)).toBeVisible();
  await expect(frame.getByRole('status', { name: 'Acknowledged' })).toHaveText('No');
});

test('Autodocs renders separate inline and iframed canvases', async({ page }) => {
  await page.goto('/?path=/docs/examples-status-notice--docs');
  const frame = preview(page);
  await expect(frame.getByRole('heading', { name: 'Review queue', exact: true }).first()).toBeVisible();
  const isolated = frame.frameLocator('iframe[src*="examples-status-notice--iframed"]').first();
  await expect(isolated.getByRole('heading', { name: 'Review queue (read only)', exact: true })).toBeVisible();
  await expect(isolated.getByRole('button', { name: 'Acknowledge' })).toBeDisabled();
});

test('composes and runs both CSF3 and CSF4 stories outside their original canvas', async({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/?path=/story/examples-portable-stories--across-story-formats');
  const frame = preview(page);
  await expect(frame.getByRole('heading', { name: 'Portable draft' })).toBeVisible();
  await expect(frame.getByRole('heading', { name: 'Portable notice' })).toBeVisible();
  await expect(frame.getByRole('status', { name: 'Acknowledged' })).toHaveText('Yes');
  expect(errors).toEqual([]);
});
