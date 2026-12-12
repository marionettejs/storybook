# Storybook demo and consumer pilot

The [Storybook demo artifact workflow](../.github/workflows/demo.yml) builds the public repository's example for pull requests and manual runs. It does not publish a site. The live demo and a successful pilot outside this repository are tracked in [#3](https://github.com/marionettejs/storybook/issues/3).

## Preview a pull request's demo

Open the **Storybook demo artifact** check, then download and extract the `storybook-demo-<sha>` artifact from the run summary. GitHub requires sign-in to download it, and it expires after seven days. From the directory containing the extracted `index.html`, run `python3 -m http.server 6006 --bind 127.0.0.1` and open <http://localhost:6006>. Storybook loads its assets over HTTP, so don't open the HTML file directly.

To build the same files yourself, use Node 24 and run from the repository root:

```sh
npm ci
npm run build --workspace example
python3 -m http.server 6006 --bind 127.0.0.1 --directory example/dist/storybook
```

- In **Draft Editor → Blank**, type a draft, then change the title in Controls. Save a draft, then edit it without saving. The last saved text should stay unchanged. Restore it without firing another Save action. The title can change without replacing either version.
- Switch to another story and back to Blank. It should open a new blank View. The [browser tests](../example/test/storybook.spec.js) check teardown more directly.
- Open **Draft Editor → Docs** and show its code. The usage example should show a Marionette View and Region, not the preview host element.
- Use **Status Notice** to try a story with an interaction test. Run `npm exec --workspace example -- vitest run` locally after installing Playwright Chromium (`npm exec -- playwright install chromium`), or see the packed consumer CI check for the full suite. A static build does not run Vitest or serve the MCP development endpoint.
- **Mount Failure** contains intentional failures for regression testing. Those are expected in preview artifacts, not a sign that the ordinary examples failed.

## Test the curated public build

The same workflow also uploads a separate `storybook-public-demo-<sha>` artifact.
It opens to **Start here**, led by Notification Preferences. Draft Editor is a
second integration example, alongside Button and Accordion under **Components**.
Status Notice and other test fixtures stay in the test artifact. To exercise the public artifact path
locally after installing Chromium, run from `example/`:

```sh
STORYBOOK_PUBLIC_DEMO=1 npm exec -- storybook build --output-dir dist/demo-site/storybook
npm exec -- playwright test --config public-demo/playwright.config.js
```

The smoke test serves the artifact under `/storybook/`, as a project site would,
rather than testing only the domain root. Neither artifact deploys a site.
In the curated Docs, **Show code** reveals the actual View implementation;
**Mount the View** shows standalone setup and event wiring separately.
The tests copy those files into a fresh folder, build with Vite and interact
with the mounted View outside Storybook using the installed dependencies.

Each inline Docs example and the story Canvas has its own View. Controls update
that View in place. Switching between Docs and Canvas starts fresh. The curated
build omits the Backgrounds, Grid and Outline tools because changing a toolbar
global can rebuild every inline Docs example. The full example keeps those tools.

Verify these paths relative to the deployed demo directory before adding a link
to the README:

- `./` (opens `?path=/docs/start-here--docs`)
- `?path=/story/examples-draft-editor--blank`
- `?path=/story/examples-notification-preferences--default`
- `?path=/story/components-button--default`
- `?path=/story/components-accordion--default`
- `?path=/docs/examples-draft-editor--docs`

## Publish the demo to GitHub Pages

Once GitHub Pages is approved, set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**. In **Settings → Environments → github-pages**, restrict deployments to the `main` branch.

After the workflow is merged and normal CI is green on `main`, run **Actions → Publish Storybook demo → Run workflow** and select `main` (or run `gh workflow run publish-demo.yml --ref main`). This manual workflow rebuilds the curated demo and smoke-tests it under `/storybook/` before handing the static artifact to Pages. The pull-request workflow remains artifact-only.

Open the deployed URL from the workflow's `github-pages` environment and check the links above, including the story iframe and assets. Add the README links only after that public check passes. Repeat the hosted checks after subsequent deploys.

## Pilot in a separate consumer

Pick one real, standalone Marionette View, such as a widget with a few display states and an editable or actionable element. Use only synthetic data and substitute the consumer's dependencies with small fakes where needed. Keep any private consumer code, fixtures, and screenshots in that consumer's repo.

1. Record the consumer commit and Node, Storybook, Vite and Marionette versions. Build the framework tarball with `npm pack --workspace package --pack-destination /tmp` from an exact integration commit. Install the archive in the consumer instead of linking this workspace. Follow the package's [setup guide](../package/README.md).
2. Write one typed or JavaScript story with a real Marionette View, Controls updating an input, and a user-visible action. A typed draft or selection should survive a Controls update. Include one empty or error/loading variant if the component has that state.
3. Run an interaction test asserting the user-visible effect and action payload. Switch away and back and verify the old View is destroyed, its subscription is released, and the new story starts fresh. Use a test fake to observe subscription counts if the original service is not suitable for a story.
4. Run a static build and smoke-test the published output locally. Record the commands, time from clean checkout to the first working story, workarounds, and gaps. Record only a non-sensitive summary in [#3](https://github.com/marionettejs/storybook/issues/3) and file concrete follow-ups.

The pilot is evidence for a community listing later; it is not a listing submission.
