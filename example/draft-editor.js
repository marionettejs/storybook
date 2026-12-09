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

const DraftActions = View.extend({
  className: 'demo-actions',
  template: ({ canRestore }) => html`
    <button type="button" class="demo-button" data-save>Save draft</button>
    <button type="button" class="demo-button" data-variant="secondary" data-restore
      ?disabled=${!canRestore}>Restore last saved</button>
  `,
  triggers: { 'click [data-save]': 'save', 'click [data-restore]': 'restore' },
  modelEvents: { 'change:canRestore': 'render' },
});

export const DraftEditor = View.extend({
  className: 'draft-editor',
  templateContext() {
    return { initialDraft: this.initialDraft };
  },
  template: ({ initialDraft }) => html`
    <div data-title></div>
    <p class="demo-hint">Save some text, then edit it. Restore last saved to undo those edits.</p>
    <label>Draft <textarea rows="3" .value=${initialDraft}></textarea></label>
    <div data-actions></div>
    <div data-snapshot></div>
  `,
  regions: { title: '[data-title]', actions: '[data-actions]', snapshot: '[data-snapshot]' },
  ui: { draft: 'textarea' },
  events: { 'input @ui.draft': 'onDraftInput' },
  childViewEvents: { save: 'save', restore: 'restore' },

  initialize({ title, initialDraft = null }) {
    this.title = title;
    this.initialDraft = initialDraft ?? '';
    this.snapshot = new Model({ text: initialDraft, canRestore: false });
  },

  onRender() {
    this.showChildView('title', new TextHeading({ title: this.title }));
    this.showChildView('actions', new DraftActions({ model: this.snapshot }));
    this.showChildView('snapshot', new SavedDraft({ model: this.snapshot }));
  },

  setTitle(title) {
    this.title = title;
    this.getChildView('title').setTitle(title);
  },

  onDraftInput() {
    const saved = this.snapshot.get('text');
    const { value } = this.getUI('draft')[0];
    this.snapshot.set('canRestore', saved !== null && value !== saved);
  },

  save() {
    const { value } = this.getUI('draft')[0];
    this.snapshot.set({ text: value, canRestore: false });
    this.trigger('save', value);
  },

  restore() {
    const input = this.getUI('draft')[0];
    input.value = this.snapshot.get('text');
    input.focus();
    this.snapshot.set('canRestore', false);
  },

  onDestroy() {
    this.snapshot.destroy();
  },
});
