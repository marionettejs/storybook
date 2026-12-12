import { fn } from 'storybook/test';

import { DraftEditor } from './draft-editor.js';
import implementation from './draft-editor.js?raw';
import textHelpers from './demo-text.js?raw';
import { viewDocs } from './public-demo/view-docs.js';
import { marionetteStory, marionetteSource } from 'storybook-marionette-vite';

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

function draftSource({ title, initialDraft }) {
  return `import { Region } from 'marionette';
import { DraftEditor } from './draft-editor.js';

const view = new DraftEditor(${ JSON.stringify({ title, initialDraft }, null, 2) });
view.on('save', (draft) => console.log(draft));

const region = new Region({ el: '#app' });
region.show(view);`;
}

const publicDocs = viewDocs(
  'Save keeps a snapshot in this editor. Restore returns to it without saving. Changing the title keeps both versions. Each example in Docs has its own draft, separate from Canvas. Reloading starts over.',
  'draft-editor.js', implementation,
  draftSource({ title: 'New draft', initialDraft: null }),
  [['demo-text.js', textHelpers]],
);

export default {
  ...(import.meta.env.STORYBOOK_PUBLIC_DEMO
    ? { parameters: { docs: publicDocs } }
    : marionetteSource(draftSource)),
  title: 'Integration Examples/Draft Editor',
  id: 'examples-draft-editor',
  tags: ['autodocs'],
  argTypes: {
    title: { control: 'text', description: 'Changes the heading without replacing the input.' },
    initialDraft: { control: false },
    onSave: { table: { disable: true } },
  },
};

export const Blank = {
  render: editorStory(),
  args: { title: 'New draft', initialDraft: null, onSave: fn() },
};

const prefilled = { title: 'Continue editing', initialDraft: 'An existing draft' };

export const Prefilled = {
  render: editorStory(),
  parameters: {
    docs: {
      source: {
        code: `import { Region } from 'marionette';
import { DraftEditor } from './draft-editor.js';

const saved = new DraftEditor({ title: 'Continue editing', initialDraft: 'An existing draft' });
saved.on('save', (draft) => console.log(draft));

const region = new Region({ el: '#app' });
region.show(saved);`,
      },
    },
  },
  args: { ...prefilled, onSave: fn() },
};

// Keep the literal fixture available to the internal static story-docs extractor.
if (import.meta.env.STORYBOOK_PUBLIC_DEMO) {
  Prefilled.parameters.docs = publicDocs;
}
