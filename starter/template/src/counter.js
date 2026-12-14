import { html } from '@mnjs/html';
import { View } from 'marionette';

export const CounterView = View.extend({
  template: ({ label, count }) => html`<button type="button">${label}: ${count}</button>`,
  ui: { button: 'button' },
  events: { 'click @ui.button': 'increment' },

  initialize({ label }) {
    this.label = label;
    this.count = 0;
  },

  templateContext() {
    return { label: this.label, count: this.count };
  },

  setLabel(label) {
    this.label = label;
    this.render();
  },

  increment() {
    this.count += 1;
    this.render();
    this.trigger('increment', this.count);
  },
});
