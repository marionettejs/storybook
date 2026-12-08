# Test Marionette stories

Start with Storybook’s Vitest addon for interactions inside a story. Use a portable story when you want to reuse the same scenario in a test you own. Use browser E2E for actions that cross the boundary between Storybook's toolbar or panels and the preview (such as changing a Control or switching stories).

## Run the examples

From the root of this repository:

```sh
npm ci
npm exec -- playwright install chromium
npm exec --workspace example -- vitest run
npm exec --workspace example -- vitest run --config portable-testing/vitest.config.js
```

On Linux hosts missing browser libraries, use `npm exec -- playwright install --with-deps chromium`. The checked-in example also accepts `PLAYWRIGHT_CHROMIUM_EXECUTABLE` for an existing compatible Chromium; normally leave it unset so Playwright uses its installed browser. See [the tested versions](compatibility.md) before updating the pins or carrying the recipe into another project.

## Run interactions with the Storybook Vitest addon

In a configured Marionette Storybook, include `'@storybook/addon-vitest'` in the `addons` array in `.storybook/main.js`. Add the addon, Vitest, `@vitest/browser-playwright`, and Playwright for your supported versions; the [example dependency list](../example/package.json) shows the versions used together here. Create a Vitest config with the addon plugin and a Chromium instance:

```js
import { fileURLToPath } from 'node:url';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [
    storybookTest({ configDir: fileURLToPath(new URL('./.storybook', import.meta.url)) }),
  ],
  test: {
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: 'chromium' }],
    },
  },
});
```

Assert what the user can see and what the action emits. The [Status Notice story](../example/status-notice.stories.js) tests both the disabled button and the callback:

```js
import { expect } from 'storybook/test';

// Default is a CSF 4 story; its onAcknowledge arg is a Storybook fn().
Default.test('updates the notice and dispatches the action', async ({ canvas, userEvent, args }) => {
  const button = canvas.getByRole('button', { name: 'Acknowledge' });
  await userEvent.click(button);
  await expect(button).toBeDisabled();
  await expect(args.onAcknowledge).toHaveBeenCalledOnce();
});
```

A story's `play` function is useful when you want the interaction to run on opening that story too. A named `.test()` on a CSF 4 story keeps a separate assertion out of ordinary story viewing. The addon runs the browser tests with `vitest run`, without starting the Storybook manager.

## Reuse a portable story in your own Vitest suite

Use [a normal Vitest browser config](../example/portable-testing/vitest.config.js) with Playwright (no Storybook addon plugin is needed in this project). Import `composeStories` from the Marionette framework, not another renderer. Here the test mounts the real Draft Editor with a test-specific Save callback:

```js
import { expect, fn, userEvent, within } from 'storybook/test';
import { composeStories } from 'storybook-framework-marionette-vite';
import { test } from 'vitest';

import * as stories from '../draft-editor.stories.js';

const { Prefilled } = composeStories(stories);

test('saves the edited value from a portable story', async () => {
  const canvasElement = document.createElement('div');
  document.body.append(canvasElement);
  const onSave = fn();

  try {
    await Prefilled.run({ canvasElement, args: { ...Prefilled.args, onSave } });
    const canvas = within(canvasElement);
    const draft = canvas.getByRole('textbox', { name: 'Draft' });
    await expect(draft).toHaveValue('An existing draft');
    await userEvent.clear(draft);
    await userEvent.type(draft, 'Updated draft');
    await userEvent.click(canvas.getByRole('button', { name: 'Save draft' }));
    await expect(onSave).toHaveBeenCalledExactlyOnceWith('Updated draft');
  } finally {
    canvasElement.remove();
  }
});
```

The canvas must be attached to the document so the Marionette story can mount. Use a fresh canvas per test and remove it afterward so the Region can destroy the retired View. The [portable test](../example/portable-testing/draft.browser.js) runs in a real browser. Jest and DOM emulators are not part of the verified matrix.

## Test the Storybook UI in a browser

The [Playwright suite](../example/test/storybook.spec.js) changes a title through **Controls**, checks the original editor keeps its in-progress text, then verifies Save reaches **Actions** with that text. It also switches stories, broadcasts another Radio refresh, and checks the retired View neither remains connected nor receives the new refresh. Asserting the visible result and cleanup catches issues that a direct call to a View method would miss.

From the repo root:

```sh
npm run build --workspace example
npm exec --workspace example -- playwright test storybook.spec.js
```

The [Playwright config](../example/playwright.config.js) serves the static build and a development preview for addon checks; leave ports 6198 and 6171 free when running it.

## Debug a failed run

- **Blank or failed story:** open the preview and read its alert and browser error. Check the first exception from the factory or render before debugging Controls. If the factory rejects an arg, the [mount-failure fixture](../example/mount-failure.stories.js) shows how correcting it in Controls retries the mount.
- **Controls change an arg but don't update the View:** add an `update(view, args)` hook to `marionetteStory` for args meant to be live. Constructor-only args don't redraw an already-mounted View. Avoid recreating the editor just to apply a title change.
- **Browser failed to launch:** install Chromium and any required host libraries, and unset an invalid `PLAYWRIGHT_CHROMIUM_EXECUTABLE` override.
- **Reporting a regression:** include the versions of Node, Storybook, Vite, Marionette, and the adapter; a minimal View and story; and the command or UI interaction that fails. For lifecycle bugs, say what should survive a Controls update and what should be destroyed at story switch.

## Before changing framework dependencies

Use `npm run typecheck` for a quick declaration check, and the two Vitest commands above for focused behavior checks. Root `npm test` runs the workspace test script. Run `npm run test:packed` before changing a framework release or dependency range: the pack check installs the tarball into a fresh consumer, verifies its integrity and exports, then runs that consumer's checks. Our [CI workflow](../.github/workflows/ci.yml) uses the packed check. For a version upgrade, check the combinations in [Compatibility](compatibility.md) that the change claims to support, not just the one on your machine.
