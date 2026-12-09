import { html } from '@mnjs/html';
import { View } from 'marionette';
import { marionetteStory } from 'storybook-marionette-vite';
import { DraftEditor } from './draft-editor.js';
export default { title: 'Examples/Mount Failure', tags: ['!autodocs', '!test'] };
export const CreateFails = {
  render: marionetteStory({
    create() { throw new Error('Example create failure'); },
  }),
};
const FailingView = View.extend({
  template: () => html`<p>Example View</p>`,
  onRender() { throw new Error('Example render failure'); },
  onDestroy() { window.dispatchEvent(new Event('example:failed-view-destroyed')); },
});

export const RenderFails = {
  render: marionetteStory({ create: () => new FailingView() }),
};

export const RecoverWithControls = {
  args: { title: 'Invalid title' },
  render: marionetteStory({
    create({ title }) {
      if (title === 'Invalid title') { throw new Error('Choose another title'); }
      return new DraftEditor({ title, initialDraft: null });
    },
    update(view, { title }) { view.setTitle(title); },
  }),
};

let wrapperCount = 0;
export const FreshWrapper = {
  args: { title: 'Wrapped draft' },
  decorators: [(Story, { canvasElement }) => {
    const wrapper = canvasElement.ownerDocument.createElement('div');
    wrapper.dataset.wrapper = String(++wrapperCount);
    wrapper.append(Story());
    return wrapper;
  }],
  render: marionetteStory({
    create: ({ title }) => new DraftEditor({ title, initialDraft: null }),
    update(view, { title }) { view.setTitle(title); },
  }),
};

const TeardownFailureView = View.extend({
  template: () => html`<h2>Throws on teardown</h2>`,
  onDestroy() { throw new Error('Example teardown failure'); },
});

export const TeardownFails = {
  render: marionetteStory({ create: () => new TeardownFailureView() }),
};
