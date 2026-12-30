# Agent quickstart · Add a View story

Start in the [standalone starter](getting-started.md#start-a-new-project) or a
[configured Vite app](getting-started.md#add-storybook-to-an-existing-app).
Check the installed Marionette version and its bundled `docs/api/view.md` and
`docs/api/region.md`. Import your app's provider setup once in the preview.
The starter registers `HtmlDomApi` in [setup.js](../starter/template/.storybook/setup.js).

For version-matched agent guidance, run `npx marionette@latest skill` at the
repository root. This installs the Codex and Claude Code loaders. From that
root, run `node .agents/skills/marionette/scripts/locate.mjs --project .`
(replace `.` with the app directory in a workspace). Follow the returned
`skillPath` and companion docs for the versions the app actually imports.

## Write one renderer and two stories

Open [CounterView](../starter/template/src/counter.js) and its
[JavaScript story](../starter/template/src/counter.stories.js). Copy that pair
for your View. Give the copied story a unique `title` (for example,
`Examples/My Counter`) and update both the View import and its `?raw` source
import. Keep the template, delegated click and count in the View.
Put this adapter on the component metadata, alongside the shared `play` test.

```js
render: marionetteStory({
  create({ label, onIncrement }) {
    const view = new CounterView({ label });
    view.on('increment', onIncrement);
    return view;
  },
  update: (view, { label }) => view.setLabel(label),
}),
```

Each CSF 3 export declares only `args`, including its own `onIncrement: fn()`
from `storybook/test`. The [TypeScript story](../starter/typescript/src/counter.stories.ts)
uses CSF 4 `preview.type<{ args: Args }>().meta(...)` to type the shared args
and `meta.story({ args })` for each variant.
A variant with a different lifecycle can supply its own
`render: marionetteStory({ create, update })` on that story. Omit `update`
only for inputs that apply at mount. Return a fresh View from `create`.
The adapter gives each canvas its own Region and destroys the View on exit.

## Verify the story

Run `npm run storybook` in the starter. With an existing app, run
`npm exec -- storybook dev --host 127.0.0.1 --port 6006`.

1. Open **Examples → My Counter → Default** (or your chosen title). After the play test clicks, click
   again. **Actions** should show `onIncrement` with 2. Edit **label** in
   Controls. The count must stay at 2.
2. Temporarily add `view.on('destroy', () => console.count('retired counter'))`
   in `create` before returning the View.
   A Control edit should keep the View alive. Switch to **Votes** and confirm
   the old View is destroyed once. Remove the probe.
3. Open **Docs**. Click one Default example and check the other stays at 1.
   **Show code** should match the View module imported with Vite's `?raw`.
4. In the starter run `npm exec -- playwright install chromium`, `npm test`,
   then `npm run build-storybook` and `npm run test:build`. For TypeScript also
   run `npm run typecheck`. After installing Chromium, the starter's
   `npm run check` runs the test, build and smoke checks together (and
   typechecks first for TypeScript). In an existing app, inspect its
   `package.json` scripts and use its [test setup](testing.md).

## Find the story with Storybook MCP

Install the standard addon on the same patch as your Storybook packages, and
the compiler required by the experimental manifest provider. Run `npm ls storybook` in your project if you need to check its version, then use the matching command (see the [starter versions](compatibility.md#starter-versions)).

### Storybook 11.0.2

```sh
npm install --save-dev --save-exact @storybook/addon-mcp@11.0.2 typescript@6.0.3
```

### Storybook 11.1.2

```sh
npm install --save-dev --save-exact @storybook/addon-mcp@11.1.2 typescript@6.0.3
```

### Configure and use MCP

In `.storybook/main.js`, keep `@storybook/addon-docs`, add
`'@storybook/addon-mcp'` to `addons`, and set the framework entry to
`{ name: 'storybook-marionette-vite', options: { docgen: true } }`.
Restart Storybook locally and connect the agent's MCP client to
`http://127.0.0.1:6006/mcp` on the dev server. Use the port Storybook printed.

From the starter directory, run `npx storybook skills component-docs --mcp`
or `npx storybook skills test-stories --mcp` for Storybook's tool instructions.
Request these skills individually.
On the previously tested versions 11.0.2 and 11.1.0, both `skills setup` and
`skills --all` failed to detect the Marionette framework.

- Call `docs-list` and match the ID in parentheses to your story title.
  The JavaScript starter and its copy can both appear as `CounterView`.
  For `Examples/My Counter`, use `examples-my-counter`.
- Pass that ID to `docs-show` (for example, `{"id":"examples-my-counter"}`) to
  list the variants and their story IDs.
- Pass your variant's story ID to `docs-show-story` (for example,
  `{"storyId":"examples-my-counter--votes"}`). Use the returned IDs if you
  chose a different title or renamed a variant.
- With the starter's Vitest addon, call `test-run` with
  `{"files":["src/my-counter.stories.js"]}` (use your story filename, including
  `.ts` for TypeScript). Check that both Default and Votes passed.

The static manifest can't expand Vite's `?raw` import. If the tool reports no
snippet, read the View file or open **Show code**. The static demo has no MCP endpoint.
