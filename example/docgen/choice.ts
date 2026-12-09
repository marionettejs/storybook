import { html } from '@mnjs/html';
import HtmlDomApi from '@mnjs/html/marionette';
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
  private selections = 0;

  constructor(args: ChoiceArgs) {
    super({
      className: 'choice-panel',
      templateContext(this: ChoicePanel) {
        return { ...this.args, selections: this.selections };
      },
      template: ({ heading, emphasis, enabled, selected, selections }: ChoiceArgs & { selections: number }) => html`
        <h2 class=${emphasis === 'strong' ? 'choice-heading-strong' : 'choice-heading-quiet'}>${heading}</h2>
        <p class="demo-hint">Selected items: <output aria-label="Selected items">${selected ?? 0}</output></p>
        <button type="button" class="demo-button" ?disabled=${!enabled}>Select option</button>
        <p class="demo-result">Selections made here <output aria-label="Selections made here">${selections}</output></p>
      `,
      ui: { select: 'button' },
      triggers: { 'click @ui.select': 'select' },
    });
    this.args = args;
  }

  updateArgs(args: ChoiceArgs) {
    this.args = args;
    this.render();
  }

  onSelect() {
    this.selections += 1;
    this.render();
    this.args.onSelect?.('option');
  }
}
ChoicePanel.setDomApi(HtmlDomApi);
