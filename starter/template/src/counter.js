import { View } from 'marionette';

export const CounterView = View.extend({
  template: () => '<button type="button"></button>',

  ui: { button: 'button' },
  events: { 'click @ui.button': 'increment' },

  initialize({ label }) {
    this.label = label;
    this.count = 0;
  },

  onRender() {
    this.updateButton();
  },

  setLabel(label) {
    this.label = label;
    this.updateButton();
  },

  increment() {
    this.count += 1;
    this.updateButton();
  },

  updateButton() {
    this.getUI('button')[0].textContent = `${this.label}: ${this.count}`;
  },
});
