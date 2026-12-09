import { Collection, DataApi } from '@mnjs/data';
import { html } from '@mnjs/html';
import HtmlDomApi from '@mnjs/html/marionette';
import { CollectionView, View } from 'marionette';
import { TextHeading } from '../../demo-text.js';

const panels = [
  { id: 'shipping', label: 'Shipping', text: 'Orders ship in two business days. Tracking is sent when the order leaves.' },
  { id: 'returns', label: 'Returns', text: 'Unused items can be returned within 30 days of delivery.' },
];

const AccordionItem = View.extend({
  className: 'demo-accordion-item',
  templateContext() {
    return { panelId: `${this.cid}-panel` };
  },
  template: ({ label, text, panelId, open }) => html`
    <h3><button type="button" aria-expanded=${String(open)} aria-controls=${panelId}>${label}</button></h3>
    <div id=${panelId} data-panel ?hidden=${!open}><p>${text}</p></div>
  `,
  ui: { button: 'button' },
  triggers: { 'click @ui.button': 'toggle' },
  modelEvents: { 'change:open': 'render' },
}).setDataApi(DataApi).setDomApi(HtmlDomApi);

const AccordionItems = CollectionView.extend({
  childView: AccordionItem,
  childViewTriggers: { toggle: 'item:toggle' },
}).setDataApi(DataApi);

export const AccordionView = View.extend({
  className: 'demo-accordion',
  template: () => html`<div data-heading></div><div data-items></div>`,
  regions: { heading: '[data-heading]', items: '[data-items]' },
  childViewEvents: { 'item:toggle': 'toggleSection' },

  initialize({ heading, initialOpen = null }) {
    this.heading = heading;
    this.open = initialOpen;
    this.items = new Collection(panels.map(panel => ({ ...panel, open: panel.id === initialOpen })));
  },

  onRender() {
    this.showChildView('heading', new TextHeading({ title: this.heading }));
    this.showChildView('items', new AccordionItems({ collection: this.items }));
  },

  setHeading(heading) {
    this.heading = heading;
    this.getChildView('heading').setTitle(heading);
  },

  toggleSection({ model }) {
    const section = model.get('id');
    const expanded = this.open !== section;
    if (this.open) this.items.get(this.open).set('open', false);
    this.open = expanded ? section : null;
    if (expanded) model.set('open', true);
    this.trigger('toggle', { section, expanded });
  },
}).setDomApi(HtmlDomApi);
