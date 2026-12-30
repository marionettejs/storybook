# Get started with Marionette Storybook

Use Node 24.15.0 or later (see the [tested versions](compatibility.md)). The beta
is available on npm under the `next` tag. Storybook's automatic framework
picker does not install it; configure it manually as shown below.

## Start a new project

With Node 24.15.0 or newer and npm, run the [starter command](../README.md#start-a-new-project)
in the parent folder. Keep `--allow-remote=root` on npm 12; omit it on older npm. Append `--ts` after `my-storybook` for TypeScript. The
starter refuses existing directories, files and symlinks, even an empty folder.
To keep an existing app, use the [manual setup](#add-storybook-to-an-existing-app).

The GitHub archive pins the starter. The new project installs the published framework and its [matching starter versions](compatibility.md#starter-versions) from npm.
Keep the generated lockfile and use `npm ci` for repeat installs.

```sh
cd my-storybook
npm run storybook
```

Open **Examples → Counter → Default**. The play function clicks once.
Click again, change **label** in Controls, and confirm the count stays at 2.
Open **Votes** to see a fresh View. See the [agent quickstart](agent-quickstart.md)
to adapt this pattern to your own View and check Actions, teardown and Docs.

```sh
npm exec -- playwright install chromium
npm test
npm run build-storybook
npm run test:build
```

TypeScript projects also provide `npm run typecheck`. On Linux hosts missing
browser libraries, use `npm exec -- playwright install --with-deps chromium`.

## Add Storybook to an existing app

Review your app’s package versions and existing configuration first. Merge
the examples below into that configuration and keep your existing providers.
For the current tested combination, install these versions. Keep all
Storybook packages on the same patch. The examples below use `@mnjs/html` for
rendering; the framework itself doesn't require a particular template renderer.

```sh
npm install --save-dev --save-exact storybook-marionette-vite@11.1.0-beta.1 \
  storybook@11.1.2 @storybook/html@11.1.2 @storybook/html-vite@11.1.2 \
  @storybook/addon-docs@11.1.2 vite@8.4.6
npm install --save-exact marionette@5.3.0 @mnjs/html@2.0.0
```

If upgrading from HTML 1, read the installed `@mnjs/html/MIGRATION.md` first
and restart the preview with a fresh View tree and runtime.

Use this configuration in `.storybook/main.js` for an ESM JavaScript project, or use the same contents in `.storybook/main.ts` for TypeScript:

```js
import { defineMain } from 'storybook-marionette-vite/node';

export default defineMain({
  framework: 'storybook-marionette-vite',
  stories: ['../src/**/*.stories.@(js|ts)'],
  addons: ['@storybook/addon-docs'],
});
```

### Configure the preview once

Copy the starter's [`.storybook/setup.js`](../starter/template/.storybook/setup.js)
and [`.storybook/preview.js`](../starter/template/.storybook/preview.js), or add
`import './setup.js'` to your existing preview:

```js
// .storybook/setup.js
import HtmlDomApi from '@mnjs/html/marionette';
import { setDomApi } from 'marionette';

setDomApi(HtmlDomApi);
```

For examples built on `@mnjs/data` Models or Collections, install
`@mnjs/data@5.3.0` and `@mnjs/utils@5.3.0` as well. Data has a broad Utils
peer range; pinning the matching version keeps one shared Utils runtime with
Marionette and Radio. Call `setDataApi(DataApi)` in that same module,
with `setDataApi` from `marionette` and `DataApi` from `@mnjs/data`. For examples that observe owned or borrowed state, also call
`setStateApi(StateApi)`, with `StateApi` from `@mnjs/data`. The
[demo setup](../example/.storybook/setup.js) shows all three calls. For standalone
use, import the setup at the app entry point before constructing Views.

Keep your app’s Vite config rather than copying one into `.storybook`.
Storybook's Vite builder loads the project config; use Storybook’s [`viteFinal`
hook](https://storybook.js.org/docs/api/main-config/main-config-vite-final)
for Storybook-only adjustments.

Copy the [Counter View](../starter/template/src/counter.js) and [JavaScript story](../starter/template/src/counter.stories.js) into `src/`. For TypeScript, use the same pattern with a typed arg and View, for example:

```ts
import { html } from '@mnjs/html';
import { View } from 'marionette';
import { marionetteStory } from 'storybook-marionette-vite';

interface MessageArgs {
  title: string;
}

class MessageView extends View {
  title: string;

  constructor(title: string) {
    super({
      templateContext(this: MessageView) { return { title: this.title }; },
      template: ({ title }: MessageArgs) => html`<p>${title}</p>`,
    });
    this.title = title;
  }

  setTitle(title: string) {
    this.title = title;
    this.render();
  }
}

export default {
  title: 'Examples/Message',
  render: marionetteStory({
    create(args: MessageArgs) {
      return new MessageView(args.title);
    },
    update: (view, args) => view.setTitle(args.title),
  }),
};

export const Default = { args: { title: 'Welcome' } };
```

```sh
npm exec -- storybook dev --port 6006
npm exec -- storybook build
```

For browser story tests on the current versions above, add `@storybook/addon-vitest` to `addons` in `.storybook/main.js` and install the test dependencies:

```sh
npm install --save-dev --save-exact @storybook/addon-vitest@11.1.2 vitest@5.1.0 \
  @vitest/browser@5.1.0 @vitest/browser-playwright@5.1.0 playwright@1.65.1
npm exec -- playwright install chromium
```

Use the [starter's Vitest configuration](../starter/template/vitest.config.js) and run `npm exec -- vitest run`. See the [framework guide](../package/README.md) for optional typed metadata, Docs snippets, and MCP.

A story mounts one View per canvas. The adapter uses a Region to destroy the View and release its listeners when the story leaves. Provide `update(view, args)` for live Controls; without it, args configure only the initial mount. See the [compatibility checklist](compatibility.md) for the verified versions and limits.

## Test a local framework checkout

From a checkout, `npm run create:starter -- ../my-storybook` uses a local
framework archive in the new project's `vendor/` directory. Append `--ts`
for TypeScript. The checkout starter uses the current versions above and
provides `npm run check` for story tests, static build and browser smoke
(plus typecheck for TypeScript). Install Chromium first with
`npm exec -- playwright install chromium`. Keep that archive with the lockfile for repeat
installs.

To try unpublished framework changes in an existing app, run this from
the root of the checkout.

```sh
mkdir -p /path/to/your-app/vendor
npm pack --workspace package --ignore-scripts --pack-destination /path/to/your-app/vendor
```

In your app, substitute `./vendor/<filename-printed-by-npm>.tgz` for
`storybook-marionette-vite@11.1.0-beta.1` in the install command above. Keep the
same peer versions and configuration.
