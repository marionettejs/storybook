import { html } from '@mnjs/html';
import HtmlDomApi from '@mnjs/html/marionette';
import { DataApi, Model } from '@mnjs/data';
import { Radio, View } from 'marionette';
import { TextHeading } from './demo-text.js';

const channel = Radio.channel('storybook-draft-editor');

const SaveStatus = View.extend({
  tagName: 'p',
  className: 'demo-result',
  attributes: { role: 'status', 'data-save-status': '' },
  modelEvents: { 'change:saved': 'render' },
  template: ({ saved }) => html`${saved ? 'Draft save confirmed.' : ''}`,
}).setDataApi(DataApi).setDomApi(HtmlDomApi);

const RefreshCount = View.extend({
  tagName: 'output',
  attributes: { 'aria-label': 'Refreshes received' },
  modelEvents: { 'change:refreshes': 'render' },
  template: ({ refreshes }) => html`${refreshes}`,
}).setDataApi(DataApi).setDomApi(HtmlDomApi);

export const DraftEditor = View.extend({
  className: 'draft-editor',
  templateContext() {
    return { initialDraft: this.initialDraft };
  },
  template: ({ initialDraft }) => html`
    <div data-title></div>
    <label>Draft <textarea rows="3" .value=${initialDraft}></textarea></label>
    <div class="demo-actions">
      <button type="button" class="demo-button" data-save>Save draft</button>
      <button type="button" class="demo-button" data-variant="secondary" data-notify>Send refresh signal</button>
    </div>
    <div data-feedback></div>
    <p class="demo-result">Refreshes received <span data-refreshes></span></p>
  `,
  regions: { title: '[data-title]', feedback: '[data-feedback]', refreshes: '[data-refreshes]' },
  ui: { draft: 'textarea', save: '[data-save]', notify: '[data-notify]' },
  events: {
    'click @ui.save': 'save',
    'input @ui.draft': 'clearSaveStatus',
    'click @ui.notify': 'notify',
  },

  initialize({ title, initialDraft }) {
    this.title = title;
    this.initialDraft = initialDraft;
    this.feedback = new Model({ saved: false, refreshes: 0 });
  },

  onRender() {
    this.showChildView('title', new TextHeading({ title: this.title }));
    this.showChildView('feedback', new SaveStatus({ model: this.feedback }));
    this.showChildView('refreshes', new RefreshCount({ model: this.feedback }));
  },

  onAttach() {
    this.listenTo(channel, 'refresh', this.onRefresh);
  },

  onDetach() {
    this.stopListening(channel, 'refresh', this.onRefresh);
  },

  setTitle(title) {
    this.title = title;
    this.getChildView('title').setTitle(title);
  },

  save() {
    this.feedback.set('saved', true);
    this.trigger('save', this.getUI('draft')[0].value);
  },

  clearSaveStatus() {
    this.feedback.set('saved', false);
  },

  notify() {
    channel.trigger('refresh');
  },

  onRefresh() {
    this.feedback.set('refreshes', this.feedback.get('refreshes') + 1);
  },
}).setDomApi(HtmlDomApi);
