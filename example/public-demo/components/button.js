import { View } from 'marionette';

export const ButtonView = View.extend({
  tagName: 'button',
  className: 'demo-button',
  attributes: { type: 'button' },
  template: () => '',
  events: { click: 'press' },

  initialize(options) {
    this.buttonArgs = options;
  },

  onRender() {
    this.update(this.buttonArgs);
  },

  press() {
    this.trigger('press');
  },

  update(options) {
    this.buttonArgs = options;
    this.el.textContent = options.label;
    this.el.dataset.variant = options.variant;
    this.el.dataset.size = options.size;
    this.el.disabled = options.disabled;
  },
});
