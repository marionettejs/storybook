# Storybook for Marionette

[![CI](https://github.com/marionettejs/storybook/actions/workflows/ci.yml/badge.svg)](https://github.com/marionettejs/storybook/actions/workflows/ci.yml)

Build, document, and test Marionette Views in Storybook. Change a View’s inputs with Controls, see its events in Actions, and test its interactions in the browser without starting your whole app.

![Status Notice in Storybook: a Marionette View preview above Controls for its title, pending count, and acknowledgment button.](docs/images/status-notice-storybook.png)

[Try the live demo](https://marionettejs.github.io/storybook/) · [New project](#start-a-new-project) · [Agent quickstart](docs/agent-quickstart.md) · [Run locally](#try-the-example) · [Write a story](#write-a-story) · [Add to your app](#add-to-your-app) · [Compatibility](docs/compatibility.md) · [Testing](docs/testing.md) · [Contribute](#contribute)

## Start a new project

With Node 24.15.0 or newer and npm, run this command from the parent folder.
It uses a pinned GitHub archive and requires that revision to be public.
Choose a directory that does not exist.

```sh
npx --allow-remote=root https://codeload.github.com/marionettejs/storybook/tar.gz/93306f3e731f3df6bc4926d5666c70041ee81c26 my-storybook
```

On npm 12, `--allow-remote=root` permits the named archive, not remote tarball dependencies. On npm 11 or earlier, omit the flag to avoid an unknown-config warning. Append `--ts` for TypeScript. The starter installs the published framework `11.0.0-beta.1` with
[matching dependencies](docs/getting-started.md#start-a-new-project).
Run `cd my-storybook` and `npm run storybook`. Try **Examples → Counter**
or follow the [agent quickstart](docs/agent-quickstart.md) to add your own View.

## Try the example

Open the [live demo](https://marionettejs.github.io/storybook/) to try a Marionette View without installing anything.

- [Draft Editor](https://marionettejs.github.io/storybook/?path=/story/examples-draft-editor--blank): Save and restore a draft, then see the View and its setup in [Docs](https://marionettejs.github.io/storybook/?path=/docs/examples-draft-editor--docs).
- [Notification Preferences](https://marionettejs.github.io/storybook/?path=/story/examples-notification-preferences--default): Change typed inputs with Controls.
- [Button](https://marionettejs.github.io/storybook/?path=/story/components-button--default) and [Accordion](https://marionettejs.github.io/storybook/?path=/story/components-accordion--default): Try keyboard interaction in smaller Views.

To run the full example locally, install Node.js 24.15.0 or newer and npm:

```sh
git clone https://github.com/marionettejs/storybook.git
cd storybook
npm ci
npm run storybook
```

Open the URL printed by Storybook. In **Draft Editor**, type a draft and then change its title in Controls. Your draft should stay put. Save to see the event in Actions, or switch stories to see a fresh View. **Status Notice** shows child Views, Docs, and an interaction test.

## Write a story

A story creates an ordinary Marionette View. It can also define how new args update that same View, instead of creating a new one on every Controls change.

This example uses `@mnjs/html` after its [one-time preview setup](docs/getting-started.md#configure-the-preview-once).

```js
import { html } from '@mnjs/html';
import { View } from 'marionette';
import { marionetteStory } from 'storybook-marionette-vite';

const NoticeView = View.extend({
  tagName: 'p',
  template: ({ title }) => html`${title}`,
  initialize({ title }) {
    this.templateContext = { title };
  },
  setTitle(title) {
    this.templateContext = { title };
    this.render();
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
export const Saved = { args: { title: 'Saved' } };
```

Storybook uses its HTML renderer and Vite; Marionette Regions mount and destroy the Views. The [full Status Notice example](example/status-notice.stories.js) shows CSF 4, Docs, and browser tests. The [Draft Editor](example/draft-editor.stories.js) shows state preservation and Actions.

## Add to your app

The npm beta is available as `storybook-marionette-vite@next`. It isn't in Storybook's automatic framework picker. The [getting-started guide](docs/getting-started.md) shows how to install and configure it in an existing Vite app, or start a standalone project from the GitHub archive. See the [compatibility table](docs/compatibility.md) for tested versions and limits.

## Contribute

Use `npm test` for workspace checks or `npm run test:packed` to install and test the exact tarball in a clean consumer. Install the browser first with `npm exec -- playwright install chromium` (add `--with-deps` on a fresh Linux host). CI runs the packed check, including types, browser interactions, Storybook’s Vitest addon, and MCP.

See the [testing guide](docs/testing.md) for browser and portable-story recipes, the [demo and pilot guide](docs/pilot.md) for release-preview artifacts, and the [release runbook](docs/releasing.md) for package verification.

See the [adoption roadmap](https://github.com/marionettejs/storybook/issues/9) for the current priorities.
