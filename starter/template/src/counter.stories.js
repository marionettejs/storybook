import { expect, fn } from 'storybook/test';
import { marionetteStory } from 'storybook-marionette-vite';
import { CounterView } from './counter.js';
import source from './counter.js?raw';

export default {
  title: 'Examples/Counter',
  component: CounterView,
  tags: ['autodocs'],
  parameters: { docs: { source: { code: source, language: 'javascript' } } },
  argTypes: { label: { control: 'text' }, onIncrement: { control: false } },
  render: marionetteStory({
    create({ label, onIncrement }) {
      const view = new CounterView({ label });
      view.on('increment', onIncrement);
      return view;
    },
    update: (view, { label }) => view.setLabel(label),
  }),
  async play({ args, canvas, userEvent }) {
    await userEvent.click(canvas.getByRole('button'));
    await expect(canvas.getByRole('button')).toHaveTextContent(`${args.label}: 1`, { normalizeWhitespace: false });
    await expect(args.onIncrement).toHaveBeenCalledWith(1);
  },
};

export const Default = { args: { label: 'Clicks', onIncrement: fn() } };
export const Votes = { args: { label: 'Votes', onIncrement: fn() } };
