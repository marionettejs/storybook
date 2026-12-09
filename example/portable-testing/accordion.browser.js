import '../.storybook/setup.js';
import { Region } from 'marionette';
import { expect, test } from 'vitest';
import { AccordionView } from '../public-demo/components/accordion.js';

test('accordion rows borrow state and the CollectionView owns its disposal', () => {
  const mount = document.createElement('div');
  document.body.append(mount);
  const region = new Region({ el: mount });
  const accordion = new AccordionView({ heading: 'Delivery', initialOpen: 'shipping' });

  try {
    region.show(accordion);
    const items = accordion.getChildView('items');
    const [shipping, returns] = [items.children.findByIndex(0), items.children.findByIndex(1)];
    const state = items.getState();
    expect(shipping.getState()).toBe(state);
    expect(returns.getState()).toBe(state);

    const oldButton = shipping.el.querySelector('button');
    expect(oldButton.getAttribute('aria-expanded')).toBe('true');
    items.removeChildView(shipping);
    expect(shipping.isDestroyed()).toBe(true);
    expect(state.isDestroyed()).toBe(false);

    state.set('openId', 'returns');
    expect(returns.el.querySelector('button').getAttribute('aria-expanded')).toBe('true');
    expect(oldButton.getAttribute('aria-expanded')).toBe('true');

    const toggles = [];
    accordion.on('toggle', event => toggles.push(event));
    returns.el.querySelector('button').click();
    expect(toggles).toEqual([{ section: 'returns', expanded: false }]);

    region.empty();
    expect(returns.isDestroyed()).toBe(true);
    expect(state.isDestroyed()).toBe(true);
  } finally {
    region.destroy();
    mount.remove();
  }
});
