import { html } from '@mnjs/html';
import HtmlDomApi from '@mnjs/html/marionette';
import { View } from 'marionette';

export const ButtonView = View.extend({
  template: ({ label, variant, size, disabled }) => html`
    <button type="button" class="demo-button"
      data-variant=${variant} data-size=${size} ?disabled=${disabled}>${label}</button>
  `,
  ui: { button: 'button' },
  events: { 'click @ui.button': 'press' },

  initialize(options) {
    this.templateContext = options;
  },

  press() {
    this.trigger('press');
  },

  update(options) {
    this.templateContext = options;
    this.render();
  },
}).setDomApi(HtmlDomApi);
