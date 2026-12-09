import type { StoryObj } from '@storybook/html';
import { expect, fn } from 'storybook/test';
import { marionetteStory } from 'storybook-marionette-vite';

import { ChoicePanel } from './choice.js';

export default {
  title: 'Integration Examples/Typed Choice',
  id: 'examples-typed-choice',
  component: ChoicePanel,
  render: marionetteStory({
    create: (args: ConstructorParameters<typeof ChoicePanel>[0]) => new ChoicePanel(args),
    update: (view, args) => view.updateArgs(args),
  }),
  tags: ['autodocs'],
};

export const Default: StoryObj<ConstructorParameters<typeof ChoicePanel>[0]> = {
  parameters: {
    docs: {
      source: {
        code: `import { Region } from 'marionette';
import { ChoicePanel } from './choice.js';

const choice = new ChoicePanel({
  heading: 'Choose an option',
  enabled: true,
  emphasis: 'quiet',
  selected: 2,
  onSelect: (id) => console.log(id),
});

const region = new Region({ el: '#app' });
region.show(choice);`,
      },
    },
  },
  args: { heading: 'Choose an option', enabled: true, emphasis: 'quiet', selected: 2, onSelect: fn() },
  async play({ args, canvas, userEvent }) {
    await expect(canvas.getByRole('heading', { name: args.heading })).toBeVisible();
    await expect(canvas.getByRole('status', { name: 'Selected items' })).toHaveTextContent('2');
    await userEvent.click(canvas.getByRole('button', { name: 'Select option' }));
    await expect(args.onSelect).toHaveBeenCalledWith('option');
  },
};
