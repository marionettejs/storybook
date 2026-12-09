import { View } from 'marionette';
import { Model } from '@mnjs/data';

export const NoticeHeading = View.extend({
  tagName: 'h2',
  template: () => '',
  modelEvents: { 'change:title': 'onRender' },
  onRender() {
    this.el.textContent = this.model.get('title');
  },
});

export const NoticeActions = View.extend({
  triggers: { 'click @ui.acknowledge': 'acknowledge' },
  ui: { acknowledge: '[data-acknowledge]' },
  template: () => '<button type="button" class="demo-button" data-acknowledge>Acknowledge</button>',
  modelEvents: { 'change:allowAcknowledge': 'onRender', 'change:acknowledged': 'onRender' },
  onRender() {
    this.getUI('acknowledge')[0].disabled = !this.model.get('allowAcknowledge') || this.model.get('acknowledged');
  },
});

export const StatusNotice = View.extend({
  tagName: 'article',
  className: 'status-notice',
  template: () => `
    <div class="notice-heading">
      <p data-tone-label></p>
      <div data-heading></div>
    </div>
    <div data-status>
      <div><span>Pending</span> <strong data-count></strong></div>
      <div><span>Acknowledged</span> <output aria-label="Acknowledged">No</output></div>
    </div>
    <div data-actions></div>
  `,
  regions: { heading: '[data-heading]', actions: '[data-actions]' },
  ui: { count: '[data-count]', acknowledged: 'output', toneLabel: '[data-tone-label]' },
  childViewEvents: { acknowledge: 'acknowledge' },
  modelEvents: {
    'change:tone': 'updateStatus',
    'change:pending': 'updateStatus',
    'change:acknowledged': 'updateStatus',
  },
  onRender() {
    this.showChildView('heading', new NoticeHeading({ model: this.model }));
    this.showChildView('actions', new NoticeActions({ model: this.model }));
    this.updateStatus();
  },
  updateStatus() {
    const tone = this.model.get('tone');
    const acknowledged = this.model.get('acknowledged');
    this.el.dataset.tone = tone;
    this.el.toggleAttribute('data-acknowledged', acknowledged);
    this.getUI('toneLabel')[0].textContent = tone === 'warning' ? 'Warning' : 'Information';
    this.getUI('count')[0].textContent = this.model.get('pending');
    this.getUI('acknowledged')[0].value = acknowledged ? 'Yes' : 'No';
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
