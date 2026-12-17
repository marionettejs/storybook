import { html } from '@mnjs/html';
import { View } from 'marionette';

export class CounterView extends View {
  private label: string;
  private count = 0;

  constructor({ label }: { label: string }) {
    super({
      template: ({ label, count }: { label: string; count: number }) =>
        html`<button type="button">${label}: ${count}</button>`,
      templateContext(this: CounterView) {
        return { label: this.label, count: this.count };
      },
      ui: { button: 'button' },
      events: { 'click @ui.button': 'increment' },
    });
    this.label = label;
  }

  setLabel(label: string) {
    this.label = label;
    this.render();
  }

  increment() {
    this.count += 1;
    this.render();
    this.trigger('increment', this.count);
  }
}
