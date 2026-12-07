# Storybook 11 compatibility

This project uses the [Solid community framework](https://github.com/solidjs-community/storybook/tree/cc3fc342af3b448c08fbec3b15e1d22ef136559c) as a reference for what a community integration should let people do. It uses Storybook's HTML renderer rather than replacing it. The portable renderer contract is a Marionette View mounted in a Region.

| Workflow | Marionette example |
| --- | --- |
| Author and typecheck CSF 3 and CSF 4 | The Draft Editor and Status Notice use both formats. The framework supplies typed preview configuration and portable composition. |
| Change args, use Actions, and add a decorator | Edit the title or mode through Controls without losing the local draft. The decorator keeps the story's host in place. |
| Document a View or a screen with children | Autodocs covers inline stories, iframed stories, and subcomponents. Typed story args can opt into Controls and descriptions inferred from TypeScript and JSDoc. |
| Read Marionette usage in Docs | A declared View import can generate live Region and View usage; Controls update the snippet. Explicit author code wins. |
| Use agent tools to discover documented components | Storybook's standard MCP add-on reads the component manifest. The test calls `docs-list`, `docs-show`, and `docs-show-story` and checks both inferred API text and an authored Marionette snippet. |
| Reuse stories in browser tests | The browser suite exercises `play` and composes CSF 3 and CSF 4 outside the normal canvas. The official Vitest add-on runs the examples and a native CSF 4 story test in Chromium. |
| Install from the package instead of the repository workspace | CI packs and installs into a clean external fixture before checking imports, types, build, browser, and MCP behavior. |

## Scope

The alpha targets Node 24, Storybook 11.0.2, Vite 8.3.7, and Marionette 5.2.0. It doesn't reproduce JSX, Solid-specific directives, previous Storybook release tracks, or Solid's CLI auto-detection. Docgen is experimental and limited to typed story args; it isn't a full inventory of View/Model options or an exhaustive TypeScript extractor. Live snippets are driven by explicit usage metadata in the browser, not reconstructed from arbitrary View factories or exported as dynamic MCP snippets.

This framework isn't on npm or the official Storybook community list yet.
