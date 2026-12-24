# Storybook 11 compatibility

This project uses the [Solid community framework](https://github.com/solidjs-community/storybook/tree/cc3fc342af3b448c08fbec3b15e1d22ef136559c) as a reference for what a community integration should let people do. It uses Storybook's HTML renderer rather than replacing it. The portable renderer contract is a Marionette View mounted in a Region.

| Workflow | Marionette example |
| --- | --- |
| Author and typecheck CSF 3 and CSF 4 | The Draft Editor and Status Notice use both formats. The framework supplies typed preview configuration and portable composition. |
| Change args, use Actions, and add a decorator | Edit the title or mode through Controls without losing the local draft. The decorator keeps the story's host in place. |
| Document a View or a screen with children | Autodocs covers inline stories, iframed stories, and subcomponents. When docgen is enabled with TypeScript, explicit constructor args on View classes (including class expressions) or typed function args supply Controls and descriptions. JavaScript stories can declare their Controls directly. |
| Read Marionette usage in Docs | A declared View import can generate live Region and View usage; Controls update the snippet. Explicit author code wins. |
| Use agent tools to discover documented components | Storybook's standard MCP add-on reads the component manifest. The test calls `docs-list`, `docs-show`, and `docs-show-story` and checks inferred API text and an authored Marionette snippet for the same typed example. |
| Reuse stories in browser tests | The browser suite exercises `play` and composes CSF 3 and CSF 4 outside the normal canvas. The official Vitest add-on runs the examples and a native CSF 4 story test in Chromium. |
| Install from the package instead of the repository workspace | CI packs and installs into a clean external fixture before checking imports, types, build, browser, and MCP behavior. |

## Supported combinations

Node 24.15.0 is the minimum for this framework. Packed CI exercises Node 24 at that floor and Node 26 with the current consumer profile. Keep `storybook`, `@storybook/html`, `@storybook/html-vite`, and the Storybook addons on the same patch within either row.

| Packed CI profile | Node | Storybook and addons | Vite | Marionette |
| --- | --- | --- | --- | --- |
| Baseline (example pins) | 24.15.0 | 11.0.2 | 8.3.7 | 5.2.1 |
| Current | Latest 26.x | 11.0.8 | 8.4.6 | 5.2.1 |

Both profiles check `@mnjs/data`, `@mnjs/radio` and `@mnjs/utils` at 5.2.1 and
`@mnjs/html` at 1.0.1. The [starter](getting-started.md#start-a-new-project)
uses the baseline without `@mnjs/data`. Marionette brings in Radio and Utils.

The [published npm tarball](https://www.npmjs.com/package/storybook-marionette-vite/v/11.0.0-beta.2)
passed both profiles on Linux with Node 24.15.0 and 26.15.1 respectively.
To repeat that check, use the [release verification commands](releasing.md#pack-once-and-test-that-archive)
with the archive from `npm pack storybook-marionette-vite@11.0.0-beta.2` and
the integrity from `npm view storybook-marionette-vite@11.0.0-beta.2 dist.integrity`.

Both jobs start with a fresh, external consumer of the framework tarball. The current job installs baseline dependencies first, then upgrades Storybook and Vite in place without replacing the tarball or deleting the lockfile. Both jobs check dependency resolutions, imports and declarations, then run a static build, Chromium interaction and MCP tests, and Storybook's Vitest tests. The matrix verifies these combinations, not every mix of the listed versions. The npm peer ranges admit compatible patches on the 11.0 Storybook line (starting at 11.0.2), the Vite 8.3 and 8.4 lines (starting at 8.3.7 and 8.4.1), and Marionette 5.2. Only the rows above are verified in CI. New Storybook minor releases and prereleases are not automatically supported.

With the repo installed and Chromium available, repeat the baseline with `npm run test:packed` on Node 24.15.0, or run `STORYBOOK_CONSUMER_PROFILE=current npm run test:packed` on Node 26. The [packed framework guide](../package/README.md) shows the baseline install; to move to the current profile, update the Storybook packages together and Vite to the version above, then rerun your build and story tests.

## Scope

This integration doesn't reproduce JSX, Solid-specific directives, previous Storybook release tracks, or Solid's CLI auto-detection. Docgen is experimental and limited to typed story args. It is off by default. Docgen requires TypeScript `^6.0.3`; the framework itself does not require that compiler version to install. Inherited constructors don't supply args. It isn't a full inventory of View/Model options or an exhaustive TypeScript extractor. Live snippets are driven by explicit usage metadata in the browser, not reconstructed from arbitrary View factories or exported as dynamic MCP snippets.

This framework isn't on the official Storybook community list.
