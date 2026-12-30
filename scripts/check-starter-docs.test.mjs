import test from 'node:test';
import assert from 'node:assert/strict';
import { checkStarterDocs, updateStarterTable } from './check-starter-docs.mjs';

const manifest = (storybook, { check = true } = {}) => ({
  devDependencies: { 'storybook-marionette-vite': '11.1.0-beta.1', storybook, vite: '8.4.6' },
  dependencies: { marionette: '5.3.0', '@mnjs/html': '2.0.0' },
  scripts: check ? { check: 'npm test' } : {},
});
const current = manifest('11.1.2');
const historical = manifest('11.0.2', { check: false });
const quickstart = `## Find the story with Storybook MCP

### Storybook 11.0.2

\`\`\`sh
npm install --save-dev --save-exact @storybook/addon-mcp@11.0.2 typescript@6.0.3
\`\`\`

### Storybook 11.1.2

\`\`\`sh
npm install --save-dev --save-exact @storybook/addon-mcp@11.1.2 typescript@6.0.3
\`\`\`
`;
const doc = '<!-- starter-versions:start -->\n<!-- starter-versions:end -->';

test('intentionally older public starter and current checkout are both valid', () => {
  const table = updateStarterTable(doc, historical, current);
  assert.match(table, /Public archive.*no/);
  checkStarterDocs(table, quickstart, historical, current);
});
test('an archive pin change without updating its documented profile is caught', () => {
  assert.throws(() => checkStarterDocs(updateStarterTable(doc, historical, current), quickstart, current, current), /version table/);
});
test('changing a command to the wrong Storybook patch is caught', () => {
  const table = updateStarterTable(doc, current, current);
  assert.throws(() => checkStarterDocs(table, quickstart.replace('addon-mcp@11.1.2', 'addon-mcp@11.0.2'), current, current), /must match/);
  assert.throws(() => checkStarterDocs(table, quickstart.split('### Storybook 11.1.2')[0], current, current), /missing MCP install command/);
});
test('prose, spacing, code spans and line-wrapped npm commands can be revised', () => {
  const table = updateStarterTable(doc, historical, current).replaceAll('| 8.4.6 |', '| `8.4.6` |').replaceAll(' | ', '|');
  const alternate = quickstart
    .replace('### Storybook 11.1.2', '### Storybook v11.1.2')
    .replace('npm install --save-dev --save-exact @storybook/addon-mcp@11.1.2', 'npm i -D --save-exact \\'+'\n  "@storybook/addon-mcp@11.1.2"');
  checkStarterDocs('Different prose.\n'+table, alternate, historical, current);
});

test('MCP headings are scoped to that section and code fence comments are not headings', () => {
  const table = updateStarterTable(doc, current, current);
  const withNotes = quickstart.replace('### Storybook 11.1.2\n\n```sh', '### Storybook 11.1.2\n\n```sh\n# Install matching addon') + '\n## Other information\n### Storybook 11.2.0\nSome notes.\n';
  checkStarterDocs(table, withNotes, current, current);
  const split = quickstart.indexOf('### Storybook 11.1.2');
  assert.throws(() => checkStarterDocs(table, quickstart.slice(0, split) + '\n## Other information\n' + quickstart.slice(split), current, current), /missing MCP/);
});
test('a comment, another package spec or an option value cannot impersonate an addon argument', () => {
  const table = updateStarterTable(doc, current, current);
  const line = 'npm install --save-dev --save-exact @storybook/addon-mcp@11.1.2 typescript@6.0.3';
  for (const command of [
    'npm install --save-dev typescript@6.0.3 # @storybook/addon-mcp@11.1.2',
    'npm install --save-dev something@file:@storybook/addon-mcp@11.1.2 typescript@6.0.3',
    'npm install --prefix @storybook/addon-mcp@11.1.2 typescript@6.0.3',
  ]) assert.throws(() => checkStarterDocs(table, quickstart.replace(line, command), current, current), /STARTER_DOCS/);
});
test('table columns match independent expected order and check availability', () => {
  const literal = `<!-- starter-versions:start -->
| Starter | Framework | Storybook | Vite | Marionette | HTML | \`npm run check\` |
| --- | --- | --- | --- | --- | --- | --- |
| Public archive | 11.1.0-beta.1 | 11.0.2 | 8.4.6 | 5.3.0 | 2.0.0 | no |
| Current checkout | 11.1.0-beta.1 | 11.1.2 | 8.4.6 | 5.3.0 | 2.0.0 | yes |
<!-- starter-versions:end -->`;
  assert.equal(updateStarterTable(doc,historical,current),literal);
  checkStarterDocs(literal,quickstart,historical,current);
  assert.throws(()=>checkStarterDocs(literal,quickstart,{...historical,scripts:{check:'npm test'}},current),/version table/);
  assert.throws(()=>checkStarterDocs(literal,quickstart,{...historical,devDependencies:{...historical.devDependencies,'storybook-marionette-vite':'11.0.0-beta.2'}},current),/version table/);
});

test('a backslash-newline inside the addon token has shell concatenation semantics', () => {
  const table = updateStarterTable(doc, current, current);
  const broken = quickstart.replace('addon-mcp@11.1.2','addon-mcp@11.1.2' + '\\' + '\n0');
  assert.throws(() => checkStarterDocs(table, broken, current, current), /must match/);
});

test('an unversioned addon cannot accompany a matching pinned command', () => {
  const table = updateStarterTable(doc, current, current);
  for (const suffix of ['@storybook/addon-mcp', '@storybook/addon-mcp@']) {
    for (const separator of [' ', '\nnpm install --save-dev ']) {
      const broken = quickstart.replace('addon-mcp@11.1.2 typescript@6.0.3', 'addon-mcp@11.1.2 typescript@6.0.3' + separator + suffix);
      assert.throws(() => checkStarterDocs(table, broken, current, current), /explicit version/);
    }
  }
});
