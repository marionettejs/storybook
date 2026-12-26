# Changelog

## 11.1.0-beta.1 (unreleased)

Adds Marionette 5.3 support with Storybook 11.1 and retains the 5.2 baseline.
The framework runtime and types are unchanged. See the [tested versions](docs/compatibility.md)
and [upgrade instructions](package/README.md#install-into-an-existing-app).
When moving to HTML 2, restart the preview with a fresh View tree and runtime.
Docgen remains opt-in and Storybook CLI setup remains manual.

## 11.1.0-beta.0 (2026-12-24)

Adds Storybook 11.1 support and keeps 11.0 support from 11.0.2. The
framework runtime and types are unchanged. TypeScript docgen remains
experimental and opt-in. Storybook CLI setup remains manual.

Follow the [install and upgrade examples](package/README.md#install-into-an-existing-app).
Install `storybook-marionette-vite@11.1.0-beta.0` before running `npx storybook upgrade` or the framework may stay on `11.0.0-beta.2`.
Pin `storybook`, `@storybook/html`, `@storybook/html-vite` and your Storybook
addons to the same patch in one install. On 11.0, omitting the HTML renderer
can cause npm to select 11.1 and reject the install. When upgrading, check
[how Storybook passes ISO timestamps through Controls](docs/compatibility.md#upgrading-from-storybook-110).

## 11.0.0-beta.2 (2026-12-18)

Fixed missing TypeScript argument descriptions, inferred Controls, and story
snippets when Storybook sends batched requests to the documentation providers.
Single requests still work as before, and a failed item in a batch no longer
prevents the other items from getting their documentation.

Published on npm’s `next` tag. Upgrade with
`npm install --save-dev --save-exact storybook-marionette-vite@11.0.0-beta.2`.
No story or configuration changes are required. The [supported combinations](docs/compatibility.md)
are unchanged. TypeScript docgen remains opt-in and experimental.

## 11.0.0-beta.1 (2026-12-12)

The adapter now destroys the old View when Storybook aborts a render,
including when switching from Canvas to Docs while the host stays connected.
It ignores updates to an aborted render and finishes cleanup if a render
ends during mounting. Controls still update the active View in place.

After publication under `next`, upgrade with
`npm install --save-dev --save-exact storybook-marionette-vite@11.0.0-beta.1`.
No story or configuration changes are required. The [supported combinations](docs/compatibility.md)
are unchanged. TypeScript docgen remains experimental and framework setup
is still manual.

## 11.0.0-beta.0 (2026-12-09)

First public beta of `storybook-marionette-vite` on npm's `next` tag.

- Write CSF 3 and CSF 4 stories for Marionette Views using Storybook's HTML
  renderer and Vite. With an `update` handler, Controls update the existing
  View. Switching stories mounts a fresh View.
- Use Actions, decorators, portable stories, and browser tests through
  Storybook's Vitest addon. TypeScript arg docgen is opt-in.
- Verified combinations: Marionette 5.2.0 with Storybook 11.0.2 / Vite 8.3.7
  and Storybook 11.0.3 / Vite 8.4.2. See
  [compatibility](docs/compatibility.md) for peer ranges and limits.
- Configure the framework manually. The starter still runs from a checkout,
  and Storybook CLI auto-detection is not part of this release.
