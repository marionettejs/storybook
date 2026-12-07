# Storybook for Marionette with Vite

Build and test Marionette Views in Storybook. This framework uses Storybook's HTML renderer and Vite. Marionette still owns the View lifecycle: each story mounts through a Region, Controls update the existing View, and teardown destroys the View and its subscriptions.

**Status: experimental, source-only prerelease.** No npm package has been published. Storybook does not yet list this as a community framework, and `storybook init` does not detect it. The current tested combination is Node 24, Storybook 11.0.2, Marionette 5.2.0, and Vite 8.3.7.

## Run the example

```sh
git clone https://github.com/marionettejs/storybook.git
cd storybook
npm ci
npm run storybook
```

Open the address printed by Storybook. The Draft Editor demonstrates Controls, Actions, and independent copies in Docs. For the Chromium integration suite, run `npm exec -- playwright install chromium`, then `npm test`.

## Try it in your app

Read the [framework install and story guide](package/README.md) for a local tarball install and copyable configuration. The open-source package, example, and browser tests are kept together; no changes to Marionette core are required.
