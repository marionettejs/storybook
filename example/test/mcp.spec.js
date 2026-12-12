import { expect, test } from '@playwright/test';

test('the Storybook MCP reads generated Marionette component docs', async ({ request }) => {
  const endpoint = 'http://127.0.0.1:6171/mcp';
  const headers = { accept: 'application/json, text/event-stream' };
  let id = 0;

  async function rpc(method, params = {}) {
    const response = await request.post(endpoint, {
      headers,
      data: { jsonrpc: '2.0', method, params, ...(method.startsWith('notifications/') ? {} : { id: ++id }) },
    });
    expect(response.ok()).toBe(true);
    const session = response.headers()['mcp-session-id'];
    if (session) { headers['mcp-session-id'] = session; }
    const text = await response.text();
    if (!text) { return; }
    const message = JSON.parse(text.split('\n').find(line => line.startsWith('data: '))?.slice(6) ?? text);
    expect(message.error).toBeUndefined();
    return message.result;
  }

  const initialized = await rpc('initialize', {
    protocolVersion: '2025-03-26',
    capabilities: {},
    clientInfo: { name: 'marionette-storybook-tests', version: '1' },
  });
  expect(initialized.serverInfo.name).toBe('@storybook/addon-mcp');
  await rpc('notifications/initialized');
  const catalog = await rpc('tools/call', { name: 'docs-list', arguments: {} });
  expect(catalog.content[0].text).toContain('ChoicePanel (examples-typed-choice)');
  const details = await rpc('tools/call', { name: 'docs-show', arguments: { id: 'examples-typed-choice' } });
  expect(details.isError).not.toBe(true);
  expect(details.content[0].text).toContain('Sets the emphasis of the choice.');
  const choice = await rpc('tools/call', { name: 'docs-show-story', arguments: { storyId: 'examples-typed-choice--default' } });
  expect(choice.isError).not.toBe(true);
  expect(choice.content[0].text).toContain("const choice = new ChoicePanel(");
  expect(choice.content[0].text).toContain("heading: 'Choose an option'");
  expect(choice.content[0].text).toContain('region.show(choice);');
  const story = await rpc('tools/call', { name: 'docs-show-story', arguments: { storyId: 'examples-draft-editor--prefilled' } });
  expect(story.isError).not.toBe(true);
  expect(story.content[0].text).toContain("const saved = new DraftEditor({ title: 'Continue editing', initialDraft: 'An existing draft' });");
  expect(story.content[0].text).toContain('region.show(saved);');
});
