/// <reference types="vite/client" />

import { fn } from 'storybook/test';
import { marionetteStory } from 'storybook-marionette-vite';

import { NotificationPreferences } from './notification-preferences.js';
import implementation from './notification-preferences.ts?raw';

type Preferences = ConstructorParameters<typeof NotificationPreferences>[0];

const usage = [
  'Change delivery settings in Controls, then check the preview in the canvas. The switch and radio options are inferred from the View’s constructor type.',
  '',
  '**View implementation:** Choose **Show code** below to see the actual TypeScript class and its constructor options.',
  '',
  '### Mount the View',
  '',
  'Configure Marionette once as shown in Start here, then add an element such as `<div id="app"></div>`:',
  '',
  '```ts',
  "import { Region } from 'marionette';",
  "import { NotificationPreferences } from './notification-preferences.js';",
  '',
  'const preferences = new NotificationPreferences({',
  '  enabled: true,',
  "  channel: 'email',",
  "  frequency: 'weekly',",
  "  onSummaryChange: (included) => console.log('Summary included:', included),",
  '});',
  '',
  "const region = new Region({ el: '#app' });",
  'region.show(preferences);',
  '```',
].join('\n');

export default {
  title: 'Integration Examples/Notification Preferences',
  id: 'examples-notification-preferences',
  component: NotificationPreferences,
  tags: ['autodocs'],
  render: marionetteStory({
    create: (args: Preferences) => new NotificationPreferences(args),
    update: (view, args) => view.updatePreferences(args),
  }),
  // Docgen infers controls from the constructor; the snippet is the View itself.
  parameters: {
    docs: {
      description: { component: usage },
      source: { code: implementation, language: 'typescript' },
    },
  },
};

export const Default = {
  args: {
    enabled: true,
    channel: 'email',
    frequency: 'weekly',
    onSummaryChange: fn(),
  } satisfies Preferences,
};
