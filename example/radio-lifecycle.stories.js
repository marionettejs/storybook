import { Model } from '@mnjs/data';
import { html } from '@mnjs/html';
import { Radio, View } from 'marionette';
import { marionetteStory } from 'storybook-marionette-vite';

const channel = Radio.channel('storybook-radio-fixture');
const RadioSubscriber = View.extend({
  template: ({ refreshes }) => html`
    <button type="button" data-send>Send refresh signal</button>
    <output aria-label="Refreshes received">${refreshes}</output>
  `,
  events: { 'click [data-send]': 'broadcast' },
  modelEvents: { 'change:refreshes': 'render' },
  initialize() { this.listenTo(channel, 'refresh', this.refresh); },
  broadcast() { channel.trigger('refresh'); },
  refresh() { this.model.set('refreshes', this.model.get('refreshes') + 1); },
  onDestroy() { this.model.destroy(); },
});

export default {
  title: 'Examples/Radio Lifecycle',
  tags: ['autodocs'],
  render: marionetteStory({
    create: () => new RadioSubscriber({ model: new Model({ refreshes: 0 }) }),
  }),
};

export const Listening = {};
export const AnotherSubscriber = {};
