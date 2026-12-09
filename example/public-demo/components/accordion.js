import { View } from 'marionette';

const panels = {
  shipping: {
    label: 'Shipping',
    text: 'Orders ship in two business days. Tracking is sent when the order leaves.',
  },
  returns: {
    label: 'Returns',
    text: 'Unused items can be returned within 30 days of delivery.',
  },
};

const AccordionItem = View.extend({
  className: 'demo-accordion-item',
  template: () => `
    <h3><button type="button" aria-expanded="false"></button></h3>
    <div data-panel hidden><p></p></div>
  `,
  ui: { button: 'button', panel: '[data-panel]', content: 'p' },
  triggers: { 'click @ui.button': 'toggle' },

  initialize({ section }) {
    this.section = section;
  },

  onRender() {
    const button = this.getUI('button')[0];
    const panel = this.getUI('panel')[0];
    const { label, text } = panels[this.section];
    button.textContent = label;
    panel.id = `${ this.cid }-panel`;
    button.setAttribute('aria-controls', panel.id);
    this.getUI('content')[0].textContent = text;
  },

  setOpen(open) {
    this.getUI('button')[0].setAttribute('aria-expanded', String(open));
    this.getUI('panel')[0].hidden = !open;
  },
});

export const AccordionView = View.extend({
  className: 'demo-accordion',
  template: () => '<h2></h2><div data-shipping></div><div data-returns></div>',
  ui: { heading: 'h2' },
  regions: { shipping: '[data-shipping]', returns: '[data-returns]' },
  childViewEvents: { toggle: 'toggleSection' },

  initialize({ heading, initialOpen = null }) {
    this.heading = heading;
    this.open = initialOpen;
  },

  onRender() {
    this.setHeading(this.heading);
    for (const section of Object.keys(panels)) {
      this.showChildView(section, new AccordionItem({ section }));
    }
    this.updatePanels();
  },

  setHeading(heading) {
    this.heading = heading;
    this.getUI('heading')[0].textContent = heading;
  },

  toggleSection(child) {
    const section = child.section;
    this.open = this.open === section ? null : section;
    this.updatePanels();
    this.trigger('toggle', { section, expanded: this.open === section });
  },

  updatePanels() {
    for (const section of Object.keys(panels)) {
      this.getChildView(section).setOpen(this.open === section);
    }
  },
});
