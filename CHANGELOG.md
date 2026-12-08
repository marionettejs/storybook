# Changelog

## 11.0.0-beta.0 (unreleased)

First public beta candidate for `storybook-framework-marionette-vite` on npm's
`next` tag. There is no previous registry release to migrate from.

- Write CSF 3 and CSF 4 stories for Marionette Views using Storybook's HTML
  renderer and Vite. With an `update` handler, Controls update the existing
  View; switching stories mounts a fresh View.
- Use Actions, decorators, portable stories, and browser tests through
  Storybook's Vitest addon. TypeScript arg docgen is opt-in.
- Verified combinations: Marionette 5.2.0 with Storybook 11.0.2 / Vite 8.3.7
  and Storybook 11.0.3 / Vite 8.4.2. See
  [compatibility](docs/compatibility.md) for peer ranges and limits.
- Configure the framework manually. The starter still runs from a checkout,
  and Storybook CLI auto-detection is not part of this release.
