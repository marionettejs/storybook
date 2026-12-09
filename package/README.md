# Storybook for Marionette with Vite

Experimental framework for Storybook 11. It uses Storybook’s stock HTML renderer and Vite. Marionette Views mount and tear down through Marionette Regions.

## Install into an existing app

Use Node 24.15.0 or later. Keep the Storybook packages on the same patch; see the [compatibility table](https://github.com/marionettejs/storybook/blob/main/docs/compatibility.md) for the tested combinations. Include `@storybook/addon-docs` for Docs and example galleries.

Once the beta is available on npm, install it explicitly with this tested baseline:

```sh
npm install --save-dev --save-exact storybook-marionette-vite@11.0.0-beta.0 storybook@11.0.2 @storybook/html@11.0.2 @storybook/html-vite@11.0.2 @storybook/addon-docs@11.0.2 vite@8.3.7
npm install --save-exact marionette@5.2.0
```

For an unpublished checkout, run `npm pack --workspace package --ignore-scripts` in the framework repo and substitute the path to the resulting tarball for `storybook-marionette-vite@11.0.0-beta.0`.

```js
// .storybook/main.js
import { defineMain } from 'storybook-marionette-vite/node';

export default defineMain({
  framework: 'storybook-marionette-vite',
  stories: ['../src/**/*.stories.js'],
  addons: ['@storybook/addon-docs'],
});
```

```js
// .storybook/preview.js
import { definePreview } from 'storybook-marionette-vite';

export default definePreview({ addons: [] });
```

```js
// src/message.stories.js
import { marionetteStory } from 'storybook-marionette-vite';
import preview from '../.storybook/preview.js';
import { MessageView } from './message.js';

const meta = preview.meta({
  title: 'Examples/Message',
  tags: ['autodocs'],
  argTypes: { title: { control: 'text' } },
  render: marionetteStory({
    create: args => new MessageView(args),
    update: (view, args) => view.setTitle(args.title),
  }),
});

export const Default = meta.story({ args: { title: 'Welcome' } });
```

Use a separate adapter invocation for stories that need different View factories or updates. Provide `update(view, args)` to apply Controls to the mounted View without losing local state. Without it, args only configure the View at mount; later arg changes do not remount it. Separate canvases get separate Views. The same render adapter works with CSF 3’s default metadata and named story exports.

Run `npm exec -- storybook dev --port 6006` to open the workshop.

## Reuse a story in browser tests

```js
import { composeStories } from 'storybook-marionette-vite';
import * as stories from './message.stories.js';

const { Default } = composeStories(stories);
const canvasElement = document.body.appendChild(document.createElement('div'));
try {
  await Default.run({ args: { title: 'Test title' }, canvasElement });
  // Assert against the mounted View in canvasElement.
} finally {
  canvasElement.remove(); // Tears down the Region and its View.
}
```

`composeStory(story, meta)` composes a single CSF 3 story with its metadata; for CSF 4, use `composeStory(story)`. CSF 4 carries its preview annotations. For CSF 3 outside Storybook, call `setProjectAnnotations` once in your test setup when stories need global decorators or parameters. Storybook’s Vitest addon applies those annotations itself.

This package does not auto-detect through `storybook init`.

## Generate Controls, Docs, and component metadata from typed story args

Docgen is experimental and off by default. Install the tested TypeScript version:

```sh
npm install --save-dev --save-exact typescript@6.0.3
```

The framework can install without TypeScript 6 when docgen is off. Enabling
this feature requires a supported TypeScript 6 compiler (`^6.0.3`); TypeScript 7
docgen is not supported by this beta.

Enable `framework.options.docgen` as shown below. Include your `.stories.ts` files and put a View class with a typed first constructor parameter in `meta.component`. Typed functions with a first args parameter also work. For example:

```ts
import { marionetteStory } from 'storybook-marionette-vite';
import { ChoicePanel } from './choice.js';

export default {
  component: ChoicePanel,
  tags: ['autodocs'],
  render: marionetteStory({
    create: (args: ConstructorParameters<typeof ChoicePanel>[0]) => new ChoicePanel(args),
  }),
};
```

This describes the public story args, not every attribute on a View or Model. String, number, boolean, and literal unions get inferred Controls; callbacks do not. Use JSDoc for descriptions and explicit Storybook `argTypes` to override Canvas and Docs Controls or to document JavaScript stories without TypeScript. Constructor inference does not inspect `create`, `update`, or a template to infer an API. See the [typed choice example](https://github.com/marionettejs/storybook/blob/main/example/docgen/choice.stories.ts).

To opt in, set:

```js
framework: {
  name: 'storybook-marionette-vite',
  options: { docgen: true },
},
```

For typed documentation in MCP, install and register both `@storybook/addon-docs@11.0.2` and `@storybook/addon-mcp@11.0.2`. Start Storybook in dev mode and connect to `/mcp` to browse the component catalog and docs. To inspect the underlying JSON, build Storybook and open `manifests/components.json` for the catalog and `services/core/docgen/<component-id>.json` for inferred args in the output directory. Use `parameters.docs.source.code` to give browser Docs and MCP the same authored example; live, Controls-dependent transforms remain browser-only.

## Show a real Marionette usage snippet

With the Docs add-on and `parameters.docs.codePanel: true`, spread this opt-in helper into the story's metadata:

```js
...marionetteSource({
  view: 'MessageView',
  from: './message.js',
  args: ['title'],
}),
```

It displays the selected, serializable args as View options and mounts the View through a Region. It updates with Controls. You can supply a function returning your own snippet for more involved setup, or set `parameters.docs.source.code` to override it. Live snippets are for browser Docs and Code; the component manifest carries static descriptions, arg metadata, and authored snippets.
