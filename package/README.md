# Storybook for Marionette with Vite

Experimental source-only prerelease. Tested with Node 24, Marionette 5.2.0, Storybook 11.0.2 and Vite 8.3.7. No Marionette-specific renderer or compiler. The package supplies a framework preset and a View lifecycle adapter; Storybook supplies rendering, Controls, Actions, and Docs.

## Install into an existing app

There is no npm release yet. From a clone of this repository, make a tarball:

```sh
npm pack --workspace package --ignore-scripts
```

From your app, install that tarball and the compatible peer dependencies. If your app already has compatible Marionette or Vite versions, keep them.

```sh
npm install --save-dev /path/to/storybook/storybook-framework-marionette-vite-11.0.0-alpha.0.tgz storybook@11.0.2 @storybook/html-vite@11.0.2 vite@8.3.7
npm install marionette@5.2.0
```

Create the configuration and story below, then run `npm exec -- storybook dev --port 6006`.

```js
// .storybook/main.js
import { defineMain } from 'storybook-framework-marionette-vite/node';
export default defineMain({
  framework: 'storybook-framework-marionette-vite',
  stories: ['../src/**/*.stories.js'],
});
```

```js
// src/message.stories.js
import { marionetteStory } from 'storybook-framework-marionette-vite';
import { MessageView } from './message.js';

export default { title: 'Examples/Message' };

export const Default = {
  args: { title: 'Welcome' },
  render: marionetteStory({
    create: args => new MessageView(args),
    update: (view, args) => view.setTitle(args.title),
  }),
};
```

Use a separate adapter invocation for each story that creates a fresh View. The adapter's Region mounts in the canvas and destroys its View on teardown. Use explicit Controls updates rather than replacing the View and losing its local state. Docs canvases can show independent copies. Use explicit argTypes for otherwise untyped View options. App-level bootstrapping, framework-specific docgen and CLI auto-detection are not part of the prototype.
