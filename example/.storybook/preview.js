import './setup.js';
import { html, render } from '@mnjs/html';
import addonDocs from '@storybook/addon-docs';
import { definePreview } from 'storybook-marionette-vite';
import './preview.css';

const wrappers = new WeakMap();

// Keep the wrapper and story host in place when Controls rerender the story.
export function inWorkspace(Story, { canvasElement }) {
  let wrapper = wrappers.get(canvasElement);
  if (!wrapper) {
    wrapper = canvasElement.ownerDocument.createElement('div');
    wrapper.className = 'story-card';
    render(html`<p>Example workspace</p><div></div>`, wrapper);
    wrappers.set(canvasElement, wrapper);
  }
  const slot = wrapper.lastElementChild;
  const story = Story();
  if (slot.firstChild !== story) slot.replaceChildren(story);
  return wrapper;
}

export default definePreview({
  addons: [addonDocs()],
  parameters: {
    options: { storySort: { order: ['Start here', 'Components', 'Integration Examples', 'Examples'] } },
    controls: { sort: 'requiredFirst' },
    docs: { codePanel: true, story: { inline: true } },
  },
});
