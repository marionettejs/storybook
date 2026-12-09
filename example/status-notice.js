import { DataApi, Model } from '@mnjs/data';
import { View } from 'marionette';
import { escapeText } from './demo-text.js';

export const NoticeHeading = View.extend({
  tagName: 'h2',
  modelEvents: { 'change:title': 'render' },
  template: ({ title }) => escapeText(title),
}).setDataApi(DataApi);

const NoticeTone = View.extend({
  tagName: 'p',
  attributes: { 'data-tone-label': '' },
  modelEvents: { 'change:tone': 'render' },
  template: ({ tone }) => tone === 'warning' ? 'Warning' : 'Information',
}).setDataApi(DataApi);

const NoticePending = View.extend({
  tagName: 'strong',
  modelEvents: { 'change:pending': 'render' },
  template: ({ pending }) => String(Number(pending) || 0),
}).setDataApi(DataApi);

const NoticeAcknowledgment = View.extend({
  tagName: 'output',
  attributes: { 'aria-label': 'Acknowledged' },
  modelEvents: { 'change:acknowledged': 'render' },
  template: ({ acknowledged }) => acknowledged ? 'Yes' : 'No',
}).setDataApi(DataApi);

export const NoticeActions = View.extend({
  triggers: { 'click @ui.acknowledge': 'acknowledge' },
  ui: { acknowledge: '[data-acknowledge]' },
  template: () => '<button type="button" class="demo-button" data-acknowledge>Acknowledge</button>',
  modelEvents: { 'change:allowAcknowledge': 'syncDisabled', 'change:acknowledged': 'syncDisabled' },
  onRender() {
    this.syncDisabled();
  },
  syncDisabled() {
    this.getUI('acknowledge')[0].disabled = !this.model.get('allowAcknowledge') || this.model.get('acknowledged');
  },
});

export const StatusNotice = View.extend({
  tagName: 'article',
  className: 'status-notice',
  template: () => `
    <div class="notice-heading">
      <div data-tone></div>
      <div data-heading></div>
    </div>
    <div data-status>
      <div><span>Pending</span> <span data-pending></span></div>
      <div><span>Acknowledged</span> <span data-acknowledged-value></span></div>
    </div>
    <div data-actions></div>
  `,
  regions: {
    tone: '[data-tone]',
    heading: '[data-heading]',
    pending: '[data-pending]',
    acknowledgment: '[data-acknowledged-value]',
    actions: '[data-actions]',
  },
  childViewEvents: { acknowledge: 'acknowledge' },
  modelEvents: { 'change:tone': 'syncAppearance', 'change:acknowledged': 'syncAppearance' },
  onRender() {
    const { model } = this;
    this.showChildView('tone', new NoticeTone({ model }));
    this.showChildView('heading', new NoticeHeading({ model }));
    this.showChildView('pending', new NoticePending({ model }));
    this.showChildView('acknowledgment', new NoticeAcknowledgment({ model }));
    this.showChildView('actions', new NoticeActions({ model }));
    this.syncAppearance();
  },
  syncAppearance() {
    this.el.dataset.tone = this.model.get('tone') === 'warning' ? 'warning' : 'info';
    this.el.toggleAttribute('data-acknowledged', this.model.get('acknowledged'));
  },
  acknowledge() {
    this.model.set('acknowledged', true);
    this.trigger('acknowledge');
  },
});

export function createNotice({ onAcknowledge, ...attributes }) {
  const view = new StatusNotice({ model: new Model({ ...attributes, acknowledged: false }) });
  setAcknowledgeHandler(view, onAcknowledge);
  return view;
}

export function updateNotice(view, { onAcknowledge, ...attributes }) {
  view.model.set(attributes);
  setAcknowledgeHandler(view, onAcknowledge);
}

function setAcknowledgeHandler(view, handler) {
  if (view.onAcknowledge === handler) return;
  if (view.onAcknowledge) view.off('acknowledge', view.onAcknowledge);
  view.onAcknowledge = handler;
  if (handler) view.on('acknowledge', handler);
}
