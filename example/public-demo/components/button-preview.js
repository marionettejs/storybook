import { html } from '@mnjs/html';
import { View } from 'marionette';
import { ButtonView } from './button.js';

export const ButtonPreview = View.extend({
  className: 'button-preview',
  template: () => html`
    <h2>Button preview</h2>
    <p class="demo-hint">Try hover, press, or keyboard focus. On desktop, a press appears in Actions.</p>
    <div class="button-preview-stage" data-button></div>
  `,
  regions: { button: '[data-button]' },
  childViewEvents: { press: 'onPress' },

  initialize({ onPress, ...buttonArgs }) {
    this.reportPress = onPress;
    this.buttonArgs = buttonArgs;
  },

  onRender() {
    this.showChildView('button', new ButtonView(this.buttonArgs));
  },

  update(buttonArgs) {
    this.buttonArgs = buttonArgs;
    this.getChildView('button').update(buttonArgs);
  },

  onPress() {
    this.reportPress?.();
  },
});
