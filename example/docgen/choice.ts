import { View } from 'marionette';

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
export class ChoicePanel extends View {
  constructor({ heading }: ChoiceArgs) {
    super({ template: () => 'A choice panel', attributes: { 'aria-label': heading } });
  }
}
