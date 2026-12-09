import { html } from '@mnjs/html';
import { View } from 'marionette';

export const TextHeading = View.extend({
  tagName: 'h2',
  template: ({ title }) => html`${title}`,

  initialize({ title }) {
    this.templateContext = { title };
  },

  setTitle(title) {
    this.templateContext = { title };
    this.render();
  },
});
