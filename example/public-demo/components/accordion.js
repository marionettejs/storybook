import { Model } from '@mnjs/data';
import { html } from '@mnjs/html';
import { CollectionView, View } from 'marionette';
import { TextHeading } from '../../demo-text.js';

const AccordionItem = View.extend({
  className: 'demo-accordion-item',
  initialize({ section, label, text }) {
    this.section = section;
    this.label = label;
    this.text = text;
  },
  templateContext() {
    return {
      label: this.label,
      text: this.text,
      panelId: `${this.cid}-panel`,
      open: this.model.get('openId') === this.section,
    };
  },
  template: ({ label, text, panelId, open }) => html`
    <h3><button type="button" aria-expanded=${String(open)} aria-controls=${panelId}>${label}</button></h3>
    <div id=${panelId} data-panel ?hidden=${!open}><p>${text}</p></div>
  `,
  ui: { button: 'button' },
  triggers: { 'click @ui.button': 'toggle' },
  modelEvents: { 'change:openId': 'render' },
});

const AccordionItems = CollectionView.extend({
  childViewEvents: { toggle: 'toggleSection' },

  initialize({ initialOpen }) {
    this.selection = new Model({ openId: initialOpen });
  },

  onRender() {
    this.addChildView(new AccordionItem({
      model: this.selection, section: 'shipping', label: 'Shipping',
      text: 'Orders ship in two business days. Tracking is sent when the order leaves.',
    }));
    this.addChildView(new AccordionItem({
      model: this.selection, section: 'returns', label: 'Returns',
      text: 'Unused items can be returned within 30 days of delivery.',
    }));
  },

  toggleSection({ section }) {
    const expanded = this.selection.get('openId') !== section;
    this.selection.set('openId', expanded ? section : null);
    this.trigger('section:toggle', { section, expanded });
  },

  onDestroy() { this.selection.destroy(); },
});

export const AccordionView = View.extend({
  className: 'demo-accordion',
  template: () => html`<div data-heading></div><div data-items></div>`,
  regions: { heading: '[data-heading]', items: '[data-items]' },
  childViewTriggers: { 'section:toggle': 'toggle' },

  initialize({ heading, initialOpen = null }) {
    this.heading = heading;
    this.initialOpen = initialOpen;
  },

  onRender() {
    this.showChildView('heading', new TextHeading({ title: this.heading }));
    this.showChildView('items', new AccordionItems({ initialOpen: this.initialOpen }));
  },

  setHeading(heading) {
    this.heading = heading;
    this.getChildView('heading').setTitle(heading);
  },
});
