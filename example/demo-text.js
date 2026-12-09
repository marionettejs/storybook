import { View } from 'marionette';

// These string templates interpolate only text, never attributes or markup.
export function escapeText(value) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };
  return String(value ?? '').replace(/[&<>]/g, character => entities[character]);
}

export const TextHeading = View.extend({
  tagName: 'h2',
  template: ({ title }) => escapeText(title),

  initialize({ title }) {
    this.templateContext = { title };
  },

  setTitle(title) {
    this.templateContext = { title };
    this.render();
  },
});
