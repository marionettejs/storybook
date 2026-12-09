import { View } from 'marionette';
import { fn } from 'storybook/test';
import { marionetteSource, marionetteStory } from 'storybook-marionette-vite';
import { ButtonView } from './button.js';

// The story owns the counter; ButtonView only emits its press event.
const ButtonPreview = View.extend({
  className: 'button-preview',
  template: () => `
    <h2>Button preview</h2>
    <p class="demo-hint" data-hint></p>
    <div class="button-preview-stage" data-button></div>
    <p class="demo-result">Activations <output aria-label="Activations">0</output></p>
  `,
  regions: { button: '[data-button]' },
  ui: { count: 'output', hint: '[data-hint]' },
  childViewEvents: { press: 'recordPress' },

  initialize({ onPress, ...buttonArgs }) {
    this.reportPress = onPress;
    this.buttonArgs = buttonArgs;
  },

  onRender() {
    this.showChildView('button', new ButtonView(this.buttonArgs));
    this.update(this.buttonArgs);
  },

  update(buttonArgs) {
    this.buttonArgs = buttonArgs;
    this.getChildView('button').update(buttonArgs);
    this.getUI('hint')[0].textContent = buttonArgs.disabled
      ? 'This button cannot be activated.'
      : 'Click, tap, or press Enter or Space.';
  },

  recordPress() {
    const count = this.getUI('count')[0];
    count.value = String(Number(count.value) + 1);
    this.reportPress?.();
  },
});

export default {
  title: 'Components/Button',
  tags: ['autodocs'],
  render: marionetteStory({
    create: args => new ButtonPreview(args),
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
    variant: { description: 'Filled or outlined appearance.', control: 'inline-radio', options: ['primary', 'secondary'] },
    size: { description: 'Changes visual density without shrinking the touch target.', control: 'inline-radio', options: ['regular', 'compact'] },
    onPress: { table: { disable: true } },
  },
};

export const Default = {};
export const Secondary = { args: { label: 'Go back', variant: 'secondary', size: 'compact' } };
export const Disabled = { args: { disabled: true } };
