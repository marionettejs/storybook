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

| Packed CI profile | Node | Storybook and addons | Vite | Marionette | `@mnjs/html` |
| --- | --- | --- | --- | --- | --- |
| Baseline (example pins) | 24.15.0 | 11.0.2 | 8.3.7 | 5.2.1 | 1.0.1 |
| Current | Latest 26.x | 11.1.2 | 8.4.6 | 5.3.0 | 2.0.0 |

Both profiles check `@mnjs/data`, `@mnjs/radio` and `@mnjs/utils` at the
Marionette version in their row.

The [published 11.1.0-beta.1](https://www.npmjs.com/package/storybook-marionette-vite/v/11.1.0-beta.1)
supports Storybook 11.1 with Marionette `~5.3.0` or `~5.2.0`. Install it
explicitly with the versions in the current row; a local framework pack is only
needed for unpublished changes. When moving to HTML 2, restart the
preview with a fresh View tree and runtime. Keep one provider per tree.
See the installed
`@mnjs/html/MIGRATION.md`.

The previous starter’s
[published 11.0.0-beta.2](https://www.npmjs.com/package/storybook-marionette-vite/v/11.0.0-beta.2)
requires Storybook `~11.0.2`. It passed with Storybook 11.0.2 on Node 24.15.0
and 11.0.8 on Node 26.15.1 on Linux. To repeat those checks, use the
[release commands at the tested revision](https://github.com/marionettejs/storybook/blob/771868f7c35d477032d3eb9adf5c2c7e1a81ab91/docs/releasing.md#pack-once-and-test-that-archive)
from that checkout with the tarball from `npm pack storybook-marionette-vite@11.0.0-beta.2`
and the integrity from `npm view storybook-marionette-vite@11.0.0-beta.2 dist.integrity`.
For that revision or the [11.1.0-beta.0 revision](https://github.com/marionettejs/storybook/tree/0ee349bfbdc82906f7c5f71202e6598821b788a4),
pin `@mnjs/utils` to `5.2.1` in the example dependencies before rerunning the
packed checks. Data's peer range can otherwise select a newer copy.

Both jobs install a locally packed framework tarball in a fresh external consumer with
strict peer checks. The current job upgrades Storybook, Vite, Marionette and
the providers in place, keeping the tarball and lockfile. Both jobs check dependency
resolutions, imports and declarations, then run a static build, Chromium
interaction and MCP tests, and Storybook's Vitest tests.

The peer ranges admit Storybook `~11.0.2 || ~11.1.0`, Vite `~8.3.7 || ~8.4.1`
and Marionette `~5.2.0 || ~5.3.0`. CI verifies only the two combinations above. New
Storybook minors and prereleases require separate verification.

With the repo installed and Chromium available, run `npm run test:packed` on
Node 24.15.0 for the baseline or `STORYBOOK_CONSUMER_PROFILE=current npm run test:packed`
on Node 26 for the upgrade.

HTML 2 can render the standalone Counter under Trusted Types enforcement
with the `mnjs-html` policy. The Storybook 11.1 manager and preview also
make HTML assignments that this policy alone cannot authorize. Test the
complete Storybook build under your deployment's CSP.

## Starter versions

The [public archive](../README.md#start-a-new-project) and [checkout starter](getting-started.md#test-a-local-framework-checkout) can intentionally use different versions. These are their dependency pins (neither requires `@mnjs/data`; Marionette brings in Radio and Utils).

<!-- starter-versions:start -->
| Starter | Framework | Storybook | Vite | Marionette | HTML | `npm run check` |
| --- | --- | --- | --- | --- | --- | --- |
| Public archive | 11.1.0-beta.1 | 11.1.2 | 8.4.6 | 5.3.0 | 2.0.0 | yes |
| Current checkout | 11.1.0-beta.1 | 11.1.2 | 8.4.6 | 5.3.0 | 2.0.0 | yes |
<!-- starter-versions:end -->

## Upgrading from Storybook 11.0

Install the framework and matching Storybook packages together. Include
`@storybook/html` explicitly even when staying on 11.0.8. Otherwise npm can
select the 11.1 renderer, which requires Storybook 11.1.

If your View accepts ISO timestamps, check the type it receives after editing
a text Control. In stock Storybook HTML, entering `2026-01-14T13:45:00.000Z`
passed a `Date` to the story on 11.0.8 and a string on 11.1.0. Editing the
date picker itself produced a numeric timestamp on both versions. Convert the
value in your story if the View requires a specific type.

## Scope

This integration doesn't reproduce JSX, Solid-specific directives, previous Storybook release tracks, or Solid's CLI auto-detection. Docgen is experimental and limited to typed story args. It is off by default. Docgen requires TypeScript `^6.0.3`; the framework itself does not require that compiler version to install. Inherited constructors don't supply args. It isn't a full inventory of View/Model options or an exhaustive TypeScript extractor. Live snippets are driven by explicit usage metadata in the browser, not reconstructed from arbitrary View factories or exported as dynamic MCP snippets.

This framework isn't on the official Storybook community list.
