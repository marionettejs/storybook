import { View } from 'marionette';
import { escapeText } from '../../demo-text.js';

export const ButtonView = View.extend({
  tagName: 'button',
  className: 'demo-button',
  attributes: { type: 'button' },
  template: ({ label }) => escapeText(label),
  events: { click: 'press' },

  initialize(options) {
    this.templateContext = options;
  },

  onRender() {
    const { variant, size, disabled } = this.templateContext;
    this.el.dataset.variant = variant;
    this.el.dataset.size = size;
    this.el.disabled = disabled;
  },

  press() {
    this.trigger('press');
  },

  update(options) {
    this.templateContext = options;
    this.render();
  },
});
