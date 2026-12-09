import { DataApi, Model } from '@mnjs/data';
import { html } from '@mnjs/html';
import HtmlDomApi from '@mnjs/html/marionette';
import { live } from '@mnjs/html/directives/live.js';
import { View } from 'marionette';

type Preferences = {
  /** Whether this example has notification delivery enabled. */
  enabled: boolean;
  /** Where the notification would appear. */
  channel: 'email' | 'in-app';
  /** How often the notification would be delivered. */
  frequency: 'daily' | 'weekly';
  /** Called when the summary checkbox changes in the preview. */
  onSummaryChange?: (includeSummary: boolean) => void;
};

type PreviewState = Omit<Preferences, 'onSummaryChange'> & { includeSummary: boolean };

const DeliveryDetails = View.extend({
  modelEvents: {
    'change:enabled': 'render',
    'change:channel': 'render',
    'change:frequency': 'render',
  },
  template: ({ enabled, channel, frequency }: PreviewState) => html`
    <div class="preferences-heading">
      <h2>Notification preferences</h2>
      <span data-delivery-state=${enabled ? 'enabled' : 'paused'}>${ enabled ? 'Enabled' : 'Paused' }</span>
    </div>
    <p class="demo-hint">Preview only. Nothing is sent or saved.</p>
    <dl class="preferences-delivery">
      <div><dt>Channel</dt><dd>${ channel === 'in-app' ? 'In-app inbox' : 'Email' }</dd></div>
      <div><dt>Frequency</dt><dd>${ frequency === 'daily' ? 'Daily' : 'Weekly' }</dd></div>
    </dl>
  `,
}).setDataApi(DataApi).setDomApi(HtmlDomApi);

const DeliveryMessage = View.extend({
  tagName: 'p',
  attributes: { role: 'status', 'aria-label': 'Delivery preview' },
  modelEvents: { change: 'render' },
  template({ enabled, channel, frequency, includeSummary }: PreviewState) {
    const cadence = frequency === 'daily' ? 'daily' : 'weekly';
    const destination = channel === 'in-app'
      ? 'notification would appear in your in-app inbox'
      : 'email would arrive in your inbox';
    const summary = includeSummary ? 'Includes a short summary.' : 'No summary included.';
    const message = enabled
      ? `A ${cadence} ${destination}. ${summary}`
      : 'Notifications are paused. Enable them to change the summary option.';
    return html`${message}`;
  },
}).setDataApi(DataApi).setDomApi(HtmlDomApi);

const SummaryOption = View.extend({
  template: ({ enabled, includeSummary }: PreviewState) => html`
    <label class="preferences-summary">
      <input type="checkbox" .checked=${live(includeSummary)} ?disabled=${!enabled} />
      <span>Include a short summary</span>
    </label>
  `,
  ui: { summary: 'input' },
  events: {
    'change @ui.summary'(event: Event) {
      this.trigger('summary:change', (event.target as HTMLInputElement).checked);
    },
  },
  modelEvents: { 'change:enabled': 'render' },
}).setDataApi(DataApi).setDomApi(HtmlDomApi);

/** A preferences preview with typed delivery settings and a local summary option. */
export class NotificationPreferences extends View {
  declare model: Model<PreviewState>;
  private reportSummary: Preferences['onSummaryChange'];

  constructor(preferences: Preferences) {
    const { onSummaryChange, ...delivery } = preferences;
    super({
      model: new Model({ ...delivery, includeSummary: false }),
      className: 'notification-preferences',
      template: () => html`
        <div data-details></div>
        <div data-summary></div>
        <div class="preferences-message">
          <strong>Delivery preview</strong>
          <div data-message></div>
        </div>
      `,
      regions: { details: '[data-details]', summary: '[data-summary]', message: '[data-message]' },
      childViewEvents: { 'summary:change': 'onChangeSummary' },
    });
    this.reportSummary = onSummaryChange;
  }

  onRender() {
    this.showChildView('details', new DeliveryDetails({ model: this.model }));
    this.showChildView('summary', new SummaryOption({ model: this.model }));
    this.showChildView('message', new DeliveryMessage({ model: this.model }));
  }

  updatePreferences({ onSummaryChange, ...delivery }: Preferences) {
    this.reportSummary = onSummaryChange;
    this.model.set(delivery);
  }

  onChangeSummary(includeSummary: boolean) {
    this.model.set({ includeSummary });
    this.reportSummary?.(includeSummary);
  }
}

NotificationPreferences.setDomApi(HtmlDomApi);
