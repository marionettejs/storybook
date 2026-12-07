import { marionetteStory } from 'storybook-framework-marionette-vite';

import { ChoicePanel } from './choice.js';

export default {
  title: 'Examples/Typed Choice',
  component: ChoicePanel,
  render: marionetteStory({ create: (args: ConstructorParameters<typeof ChoicePanel>[0]) => new ChoicePanel(args) }),
  tags: ['autodocs'],
};

export const Default = {
  parameters: {
    docs: {
      source: {
        code: `import { Region } from 'marionette';
import { ChoicePanel } from './choice.js';

const choice = new ChoicePanel({ heading: 'Choose an option', enabled: true, emphasis: 'quiet' });
const region = new Region({ el: '#app' });
region.show(choice);`,
      },
    },
  },
  args: { heading: 'Choose an option', enabled: true, emphasis: 'quiet' },
};
