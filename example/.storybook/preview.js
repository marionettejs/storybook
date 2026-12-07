import addonDocs from '@storybook/addon-docs';
import { definePreview } from 'storybook-framework-marionette-vite';
import './preview.css';

const wrappers = new WeakMap();

// Keep the wrapper and story host in place when Controls rerender the story.
export function inWorkspace(Story, { canvasElement }) {
  let wrapper = wrappers.get(canvasElement);
  if (!wrapper) {
    wrapper = canvasElement.ownerDocument.createElement('div');
    wrapper.className = 'story-card';
    wrapper.innerHTML = '<p>Example workspace</p><div></div>';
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
    controls: { sort: 'requiredFirst' },
    docs: { codePanel: true, story: { inline: true } },
  },
});
