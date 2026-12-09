# Storybook for Marionette

[![CI](https://github.com/marionettejs/storybook/actions/workflows/ci.yml/badge.svg)](https://github.com/marionettejs/storybook/actions/workflows/ci.yml)

Build, document, and test Marionette Views in Storybook. Change a View’s inputs with Controls, see its events in Actions, and test its interactions in the browser without starting your whole app.

![Status Notice in Storybook: a Marionette View preview above Controls for its title, pending count, and acknowledgment button.](docs/images/status-notice-storybook.png)

[Try the example](#try-the-example) · [Write a story](#write-a-story) · [Add to your app](#add-to-your-app) · [Compatibility](docs/compatibility.md) · [Testing](docs/testing.md) · [Contribute](#contribute)

## Try the example

Install Node.js 24.15.0 or newer and npm:

```sh
git clone https://github.com/marionettejs/storybook.git
cd storybook
npm ci
npm run storybook
```

Open the URL printed by Storybook. In **Draft Editor**, type a draft and then change its title in Controls. Your draft should stay put. Save to see the event in Actions, or switch stories to see a fresh View. **Status Notice** shows child Views, Docs, and an interaction test.

## Write a story

A story creates an ordinary Marionette View. It can also define how new args update that same View, instead of creating a new one on every Controls change.

```js
import { View } from 'marionette';
import { marionetteStory } from 'storybook-marionette-vite';

const NoticeView = View.extend({
  tagName: 'p',
  template: () => '',
  initialize({ title }) {
    this.title = title;
  },
  onRender() {
    this.el.textContent = this.title;
  },
  setTitle(title) {
    this.title = title;
    this.el.textContent = title;
  },
});

export default {
  title: 'Examples/Notice',
  argTypes: { title: { control: 'text' } },
  render: marionetteStory({
    create: ({ title }) => new NoticeView({ title }),
    update: (view, { title }) => view.setTitle(title),
  }),
};

export const Default = { args: { title: 'Ready for review' } };
```

Storybook uses its HTML renderer and Vite; Marionette Regions mount and destroy the Views. The [full Status Notice example](example/status-notice.stories.js) shows CSF 4, Docs, and browser tests. The [Draft Editor](example/draft-editor.stories.js) shows state preservation and Actions.

## Add to your app

This integration isn’t available through Storybook’s automatic framework picker. Until the first npm beta is published, use the [getting-started guide](docs/getting-started.md) to create a starter or install a locally packed tarball into an existing Vite app. Once the beta is on npm, use the [package guide](package/README.md) for registry installation. Check the [compatibility table](docs/compatibility.md) for tested versions and limits.

## Contribute

Use `npm test` for workspace checks or `npm run test:packed` to install and test the exact tarball in a clean consumer. Install the browser first with `npm exec -- playwright install chromium` (add `--with-deps` on a fresh Linux host). CI runs the packed check, including types, browser interactions, Storybook’s Vitest addon, and MCP.

See the [testing guide](docs/testing.md) for browser and portable-story recipes, the [demo and pilot guide](docs/pilot.md) for release-preview artifacts, and the [release runbook](docs/releasing.md) for package verification.

See the [adoption roadmap](https://github.com/marionettejs/storybook/issues/9) for the current priorities.
