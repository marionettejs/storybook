import { fn } from 'storybook/test';
import { marionetteStory } from 'storybook-marionette-vite';
import { ButtonPreview } from './button-preview.js';
import implementation from './button.js?raw';
import harness from './button-preview.js?raw';
import textHelpers from '../../demo-text.js?raw';
import { viewDocs } from '../view-docs.js';

export default {
  title: 'Components/Button',
  tags: ['autodocs'],
  render: marionetteStory({
    create: args => new ButtonPreview(args),
    update(view, { label, variant, size, disabled }) {
      view.update({ label, variant, size, disabled });
    },
  }),
  parameters: {
    docs: viewDocs(
      'A native Button View emits a press event. The preview harness handles the activation counter separately.',
      `${implementation}
// button-preview.js (demo harness)
${harness}
// demo-text.js
${textHelpers}`,
      `import { Region } from 'marionette';
import { ButtonView } from './button.js';

const button = new ButtonView({ label: 'Continue', variant: 'primary', size: 'regular', disabled: false });
button.on('press', () => console.log('Button pressed'));

const region = new Region({ el: '#app' });
region.show(button);`,
    ),
  },
  args: { label: 'Continue', variant: 'primary', size: 'regular', disabled: false, onPress: fn() },
  argTypes: {
    variant: { description: 'Filled or outlined appearance.', control: 'inline-radio', options: ['primary', 'secondary'] },
    size: { description: 'Changes visual density without shrinking the touch target.', control: 'inline-radio', options: ['regular', 'compact'] },
    onPress: { table: { disable: true } },
  },
};

export const Default = {};
export const Secondary = { args: { label: 'Go back', variant: 'secondary', size: 'compact' } };
export const Disabled = { args: { disabled: true } };
