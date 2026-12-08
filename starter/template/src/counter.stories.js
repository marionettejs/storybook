import { expect } from 'storybook/test';
import { marionetteStory } from 'storybook-framework-marionette-vite';
import { CounterView } from './counter.js';

export default {
  title: 'Examples/Counter',
  tags: ['autodocs'],
  argTypes: { label: { control: 'text' } },
  render: marionetteStory({
    create: args => new CounterView(args),
    update: (view, args) => view.setLabel(args.label),
  }),
};

export const Default = {
  args: { label: 'Clicks' },
  async play({ args, canvas, userEvent }) {
    await userEvent.click(canvas.getByRole('button', { name: `${args.label}: 0` }));
    await expect(canvas.getByRole('button', { name: `${args.label}: 1` })).toBeVisible();
  },
};
