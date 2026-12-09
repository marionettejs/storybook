import { html } from '@mnjs/html';
import { Model } from '@mnjs/data';
import { View } from 'marionette';
import { TextHeading } from './demo-text.js';

const SavedDraft = View.extend({
  className: 'draft-snapshot',
  template: ({ text }) => html`
    <h3>Last saved</h3>
    <p role="status" aria-label="Last saved draft">${text === null ? 'Nothing saved yet.' : text || '(Empty draft)'}</p>
  `,
  modelEvents: { 'change:text': 'render' },
});

export const DraftEditor = View.extend({
  className: 'draft-editor',
  templateContext() {
    return { initialDraft: this.initialDraft };
  },
  template: ({ initialDraft }) => html`
    <div data-title></div>
    <p class="demo-hint">Save a draft, then edit it again or change its title in Controls. Compare the editor and the last saved text.</p>
    <label>Draft <textarea rows="3" .value=${initialDraft}></textarea></label>
    <button type="button" class="demo-button" data-save>Save draft</button>
    <div data-snapshot></div>
  `,
  regions: { title: '[data-title]', snapshot: '[data-snapshot]' },
  ui: { draft: 'textarea', save: '[data-save]' },
  events: { 'click @ui.save': 'save' },

  initialize({ title, initialDraft }) {
    this.title = title;
    this.initialDraft = initialDraft;
    this.snapshot = new Model({ text: null });
  },

  onRender() {
    this.showChildView('title', new TextHeading({ title: this.title }));
    this.showChildView('snapshot', new SavedDraft({ model: this.snapshot }));
  },

  setTitle(title) {
    this.title = title;
    this.getChildView('title').setTitle(title);
  },

  save() {
    const { value } = this.getUI('draft')[0];
    this.snapshot.set('text', value);
    this.trigger('save', value);
  },

  onDestroy() {
    this.snapshot.destroy();
  },
});
