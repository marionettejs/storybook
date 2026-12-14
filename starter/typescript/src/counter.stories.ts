import { expect, fn } from 'storybook/test';
import { marionetteStory } from 'storybook-marionette-vite';
import preview from '../.storybook/preview.js';
import { CounterView } from './counter.js';
import source from './counter.ts?raw';

type Args = { label: string; onIncrement: (count: number) => void };

const meta = preview.type<{ args: Args }>().meta({
  title: 'Examples/Counter',
  tags: ['autodocs'],
  parameters: { docs: { source: { code: source, language: 'typescript' } } },
  argTypes: { label: { control: 'text' }, onIncrement: { control: false } },
  render: marionetteStory({
    create({ label, onIncrement }: Args) {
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
});

export const Default = meta.story({ args: { label: 'Clicks', onIncrement: fn() } });
export const Votes = meta.story({ args: { label: 'Votes', onIncrement: fn() } });
