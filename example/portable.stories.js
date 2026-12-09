import { html } from '@mnjs/html';
import HtmlDomApi from '@mnjs/html/marionette';
import { View } from 'marionette';
import { expect, fn } from 'storybook/test';
import { composeStories, marionetteStory } from 'storybook-marionette-vite';
import * as draftStories from './draft-editor.stories.js';
import * as noticeStories from './status-notice.stories.js';

const PortableExample = View.extend({
  template: () => html`<div data-draft></div><div data-notice></div>`,
}).setDomApi(HtmlDomApi);

export default {
  title: 'Examples/Portable Stories',
  tags: ['!test'], // Nested portable stories are exercised by Playwright in the Storybook preview.
  render: marionetteStory({
    create: () => new PortableExample(),
  }),
};

export const AcrossStoryFormats = {
  async play({ canvasElement, canvas, userEvent }) {
    const { Prefilled } = composeStories(draftStories);
    const { Default } = composeStories(noticeStories);
    const draftCanvas = canvasElement.querySelector('[data-draft]');
    const noticeCanvas = canvasElement.querySelector('[data-notice]');
    const onSave = fn();
    const onAcknowledge = fn();

    await Prefilled.run({ canvasElement: draftCanvas, args: { ...Prefilled.args, title: 'Portable draft', onSave } });
    await Default.run({ canvasElement: noticeCanvas, args: { ...Default.args, title: 'Portable notice', onAcknowledge } });
    await expect(canvas.getByRole('heading', { name: 'Portable draft' })).toBeVisible();
    await expect(canvas.getByRole('heading', { name: 'Portable notice' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Save draft' }));
    await expect(onSave).toHaveBeenCalledWith('An existing draft');
    await userEvent.click(canvas.getByRole('button', { name: 'Acknowledge' }));
    await expect(onAcknowledge).toHaveBeenCalledOnce();
  },
};
