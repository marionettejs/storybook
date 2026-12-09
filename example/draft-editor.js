import { Radio, View } from 'marionette';

const channel = Radio.channel('storybook-draft-editor');

export const DraftEditor = View.extend({
  className: 'draft-editor',

  template: () => `
    <h2 data-title></h2>
    <label>Draft <textarea rows="3"></textarea></label>
    <div class="demo-actions">
      <button type="button" class="demo-button" data-save>Save draft</button>
      <button type="button" class="demo-button" data-variant="secondary" data-notify>Send refresh signal</button>
    </div>
    <p class="demo-result" data-save-status role="status"></p>
    <p class="demo-result">Refreshes received <output aria-label="Refreshes received">0</output></p>
  `,

  ui: {
    title: '[data-title]',
    draft: 'textarea',
    save: '[data-save]',
    saveStatus: '[data-save-status]',
    notify: '[data-notify]',
    refreshes: 'output',
  },

  events: {
    'click @ui.save': 'save',
    'input @ui.draft': 'clearSaveStatus',
    'click @ui.notify': 'notify',
  },

  initialize({ title, initialDraft }) {
    this.title = title;
    this.initialDraft = initialDraft;
  },

  onRender() {
    this.setTitle(this.title);
    this.getUI('draft')[0].value = this.initialDraft;
  },

  onAttach() {
    this.listenTo(channel, 'refresh', this.onRefresh);
  },

  onDetach() {
    this.stopListening(channel, 'refresh', this.onRefresh);
  },

  setTitle(title) {
    this.title = title;
    this.getUI('title')[0].textContent = title;
  },

  save() {
    this.getUI('saveStatus')[0].textContent = 'Draft save confirmed.';
    this.trigger('save', this.getUI('draft')[0].value);
  },

  clearSaveStatus() {
    this.getUI('saveStatus')[0].textContent = '';
  },

  notify() {
    channel.trigger('refresh');
  },

  onRefresh() {
    const output = this.getUI('refreshes')[0];
    output.value = Number(output.value) + 1;
  },
});
