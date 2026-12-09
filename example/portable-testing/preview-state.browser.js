import '../.storybook/setup.js';
import { Region } from 'marionette';
import { expect, test } from 'vitest';
import { DraftEditor } from '../draft-editor.js';
import { NotificationPreferences } from '../public-demo/components/notification-preferences.js';

for (const [name, create, child] of [
  ['Draft Editor', () => new DraftEditor({ title: 'Edit draft' }), 'snapshot'],
  ['Notification Preferences', () => new NotificationPreferences({
    enabled: true, channel: 'email', frequency: 'weekly',
  }), 'summary'],
]) {
  test(`${name} owns state and does not transfer disposal to its children`, () => {
    const region = new Region({ el: document.createElement('div') });
    const view = create();

    try {
      region.show(view);
      const state = view.getState();
      const leaf = view.getChildView(child);
      expect(leaf.getState()).toBe(state);

      view.getRegion(child).empty();
      expect(leaf.isDestroyed()).toBe(true);
      expect(state.isDestroyed()).toBe(false);

      region.empty();
      expect(state.isDestroyed()).toBe(true);
    } finally {
      region.destroy();
    }
  });
}
