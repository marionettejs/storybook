import { fn } from 'storybook/test';
import { marionetteSource, marionetteStory } from 'storybook-marionette-vite';
import { ButtonView } from './button.js';

export default {
  title: 'Components/Button',
  tags: ['autodocs'],
  render: marionetteStory({
    create({ onPress, ...options }) {
      const view = new ButtonView(options);
      view.on('press', onPress);
      return view;
    },
    update(view, { label, variant, size, disabled }) {
      view.update({ label, variant, size, disabled });
    },
  }),
  ...marionetteSource(({ label, variant, size, disabled }) => `import { Region } from 'marionette';
import { ButtonView } from './button.js';

const button = new ButtonView(${ JSON.stringify({ label, variant, size, disabled }, null, 2) });
button.on('press', () => console.log('Button pressed'));

const region = new Region({ el: '#app' });
region.show(button);`),
  args: { label: 'Continue', variant: 'primary', size: 'regular', disabled: false, onPress: fn() },
  argTypes: {
    variant: { control: 'inline-radio', options: ['primary', 'secondary'] },
    size: { control: 'inline-radio', options: ['regular', 'compact'] },
    onPress: { table: { disable: true } },
  },
};

export const Default = {};
export const Secondary = { args: { label: 'Go back', variant: 'secondary', size: 'compact' } };
export const Disabled = { args: { disabled: true } };
