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
};

/** A small Marionette View driven by typed Storybook args. */
export class ChoicePanel extends View {
  private args: ChoiceArgs;

  constructor(args: ChoiceArgs) {
    super({
      className: 'choice-panel',
      template: () => '<h2></h2><p>Selected items: <output aria-label="Selected items"></output></p><button type="button">Select option</button>',
      ui: { heading: 'h2', select: 'button', count: 'output' },
      triggers: { 'click @ui.select': 'select' },
    });
    this.args = args;
  }

  onRender() {
    this.updateArgs(this.args);
  }

  updateArgs(args: ChoiceArgs) {
    this.args = args;
    const heading = this.getUI('heading')![0] as HTMLHeadingElement;
    heading.textContent = args.heading;
    heading.style.fontWeight = args.emphasis === 'strong' ? 'bold' : 'normal';
    (this.getUI('select')![0] as HTMLButtonElement).disabled = !args.enabled;
    (this.getUI('count')![0] as HTMLOutputElement).value = String(args.selected ?? 0);
  }

  onSelect() {
    this.args.onSelect?.('option');
  }
}
