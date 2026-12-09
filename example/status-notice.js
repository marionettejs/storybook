import { DataApi, Model } from '@mnjs/data';
import { View } from 'marionette';
import { html } from '@mnjs/html';
import HtmlDomApi from '@mnjs/html/marionette';

export const NoticeHeading = View.extend({
  tagName: 'h2',
  modelEvents: { 'change:title': 'render' },
  template: ({ title }) => html`${title}`,
}).setDataApi(DataApi).setDomApi(HtmlDomApi);

const NoticeTone = View.extend({
  tagName: 'p',
  attributes: { 'data-tone-label': '' },
  modelEvents: { 'change:tone': 'render' },
  template: ({ tone }) => html`
    <span data-tone=${tone === 'warning' ? 'warning' : 'info'}>${tone === 'warning' ? 'Warning' : 'Information'}</span>
  `,
}).setDataApi(DataApi).setDomApi(HtmlDomApi);

const NoticePending = View.extend({
  tagName: 'strong',
  modelEvents: { 'change:pending': 'render' },
  template: ({ pending }) => html`${Number(pending) || 0}`,
}).setDataApi(DataApi).setDomApi(HtmlDomApi);

const NoticeAcknowledgment = View.extend({
  tagName: 'output',
  attributes: { 'aria-label': 'Acknowledged' },
  modelEvents: { 'change:acknowledged': 'render' },
  template: ({ acknowledged }) => html`<span ?data-acknowledged=${acknowledged}>${acknowledged ? 'Yes' : 'No'}</span>`,
}).setDataApi(DataApi).setDomApi(HtmlDomApi);

export const NoticeActions = View.extend({
  triggers: { 'click @ui.acknowledge': 'acknowledge' },
  ui: { acknowledge: '[data-acknowledge]' },
  template: ({ allowAcknowledge, acknowledged }) => html`
    <button type="button" class="demo-button" data-acknowledge
      ?disabled=${!allowAcknowledge || acknowledged}>Acknowledge</button>
  `,
  modelEvents: { 'change:allowAcknowledge': 'render', 'change:acknowledged': 'render' },
}).setDataApi(DataApi).setDomApi(HtmlDomApi);

export const StatusNotice = View.extend({
  tagName: 'article',
  className: 'status-notice',
  template: () => html`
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
  onRender() {
    const { model } = this;
    this.showChildView('tone', new NoticeTone({ model }));
    this.showChildView('heading', new NoticeHeading({ model }));
    this.showChildView('pending', new NoticePending({ model }));
    this.showChildView('acknowledgment', new NoticeAcknowledgment({ model }));
    this.showChildView('actions', new NoticeActions({ model }));
  },
  acknowledge() {
    this.model.set('acknowledged', true);
    this.trigger('acknowledge');
  },
}).setDomApi(HtmlDomApi);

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
