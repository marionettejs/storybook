import { View } from 'marionette';
import { marionetteStory } from 'storybook-framework-marionette-vite';

type ChoiceArgs = {
  /** Heading on the choice panel. */
  heading: string;
  /** Whether the choice panel is enabled. */
  enabled: boolean;
  /** Sets the emphasis of the choice. */
  emphasis: 'quiet' | 'strong';
  /** Optional number of selected items. */
  selected?: number;
  /** Called when a selection is made. */
  onSelect?: (id: string) => void;
}

/** A small Marionette View driven by typed Storybook args. */
const ChoicePanel = marionetteStory({
  create(args: ChoiceArgs) {
    return new View({
      template: () => 'A choice panel',
      attributes: { 'aria-label': args.heading },
    });
  },
});

export default {
  title: 'Examples/Typed Choice',
  component: ChoicePanel,
  tags: ['autodocs'],
};

export const Default = {
  args: { heading: 'Choose an option', enabled: true, emphasis: 'quiet' },
};
