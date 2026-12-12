import '../.storybook/setup.js';
import { expect, fn, userEvent, within } from 'storybook/test';
import { composeStories } from 'storybook-marionette-vite';
import { test } from 'vitest';

import * as stories from '../draft-editor.stories.js';

const { Prefilled } = composeStories(stories);

test('saves the edited value from a portable story', async () => {
  const canvasElement = document.createElement('div');
  document.body.append(canvasElement);
  const onSave = fn();

  try {
    await Prefilled.run({ canvasElement, args: { ...Prefilled.args, onSave } });
    const canvas = within(canvasElement);
    const draft = canvas.getByRole('textbox', { name: 'Draft' });
    await expect(draft).toHaveValue('An existing draft');
    await userEvent.clear(draft);
    await userEvent.type(draft, 'Updated draft');
    await userEvent.click(canvas.getByRole('button', { name: 'Save draft' }));
    await expect(onSave).toHaveBeenCalledExactlyOnceWith('Updated draft');
  } finally {
    canvasElement.remove();
  }
});
