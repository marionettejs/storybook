import { fn } from 'storybook/test';

import { DraftEditor } from './draft-editor.js';
import { marionetteStory, marionetteSource } from 'storybook-framework-marionette-vite';

const editorStory = () => marionetteStory({
  create({ title, initialDraft, onSave }) {
    const view = new DraftEditor({ title, initialDraft });
    view.on('save', onSave);
    return view;
  },
  update(view, { title }) {
    view.setTitle(title);
  },
});

export default {
  ...marionetteSource({ view: 'DraftEditor', from: './draft-editor.js', args: ['title', 'initialDraft'] }),
  title: 'Examples/Draft Editor',
  tags: ['autodocs'],
  argTypes: {
    title: { control: 'text', description: 'Changes the heading without replacing the input.' },
    initialDraft: { control: false },
    onSave: { table: { disable: true } },
  },
};

export const Blank = {
  render: editorStory(),
  args: { title: 'New draft', initialDraft: '', onSave: fn() },
};

export const Prefilled = {
  render: editorStory(),
  parameters: { docs: { source: { code: 'const saved = new DraftEditor({ title: \'Continue editing\', initialDraft: \'An existing draft\' });' } } },
  args: { title: 'Continue editing', initialDraft: 'An existing draft', onSave: fn() },
};
