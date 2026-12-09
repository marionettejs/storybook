import { html } from '@mnjs/html';
import HtmlDomApi from '@mnjs/html/marionette';
import { DataApi, Model } from '@mnjs/data';
import { View } from 'marionette';
import { ButtonView } from './button.js';

const ButtonHint = View.extend({
  tagName: 'p',
  className: 'demo-hint',
  modelEvents: { 'change:disabled': 'render' },
  template: ({ disabled }) => html`
    ${disabled ? 'This button cannot be activated.' : 'Click, tap, or press Enter or Space.'}
  `,
}).setDataApi(DataApi).setDomApi(HtmlDomApi);

const ActivationCount = View.extend({
  tagName: 'output',
  attributes: { 'aria-label': 'Activations' },
  modelEvents: { 'change:count': 'render' },
  template: ({ count }) => html`${count}`,
}).setDataApi(DataApi).setDomApi(HtmlDomApi);

// The story owns the counter; ButtonView only emits its press event.
export const ButtonPreview = View.extend({
  className: 'button-preview',
  template: () => html`
    <h2>Button preview</h2>
    <div data-hint></div>
    <div class="button-preview-stage" data-button></div>
    <p class="demo-result">Activations <span data-count></span></p>
  `,
  regions: { button: '[data-button]', hint: '[data-hint]', count: '[data-count]' },
  childViewEvents: { press: 'recordPress' },

  initialize({ onPress, ...buttonArgs }) {
    this.reportPress = onPress;
    this.buttonArgs = buttonArgs;
    this.feedback = new Model({ disabled: buttonArgs.disabled, count: 0 });
  },

  onRender() {
    this.showChildView('button', new ButtonView(this.buttonArgs));
    this.showChildView('hint', new ButtonHint({ model: this.feedback }));
    this.showChildView('count', new ActivationCount({ model: this.feedback }));
  },

  update(buttonArgs) {
    this.buttonArgs = buttonArgs;
    this.getChildView('button').update(buttonArgs);
    this.feedback.set('disabled', buttonArgs.disabled);
  },

  recordPress() {
    this.feedback.set('count', this.feedback.get('count') + 1);
    this.reportPress?.();
  },
}).setDomApi(HtmlDomApi);
