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

const channels = { email: 'Email', 'in-app': 'In-app inbox' };
const frequencies = { daily: 'Daily', weekly: 'Weekly' };

/** A preferences preview with typed delivery settings and a local summary option. */
export class NotificationPreferences extends View {
  private preferences: Preferences;

  constructor(preferences: Preferences) {
    super({
      className: 'notification-preferences',
      template: () => `
        <div class="preferences-heading">
          <h2>Notification preferences</h2>
          <span data-delivery-state></span>
        </div>
        <p class="demo-hint">Preview only. Nothing is sent or saved.</p>
        <dl class="preferences-delivery">
          <div><dt>Channel</dt><dd data-channel></dd></div>
          <div><dt>Frequency</dt><dd data-frequency></dd></div>
        </dl>
        <label class="preferences-summary">
          <input type="checkbox" />
          <span>Include a short summary</span>
        </label>
        <div class="preferences-message">
          <strong>Delivery preview</strong>
          <p role="status" aria-label="Delivery preview"></p>
        </div>
      `,
      ui: {
        state: '[data-delivery-state]',
        channel: '[data-channel]',
        frequency: '[data-frequency]',
        summary: 'input',
        message: '[role=status]',
      },
      events: { 'change @ui.summary': 'onChangeSummary' },
    });
    this.preferences = preferences;
  }

  onRender() {
    this.updatePreferences(this.preferences);
  }

  updatePreferences(preferences: Preferences) {
    this.preferences = preferences;
    this.el.toggleAttribute('data-paused', !preferences.enabled);
    this.getUI('state')![0].textContent = preferences.enabled ? 'Enabled' : 'Paused';
    this.getUI('channel')![0].textContent = channels[preferences.channel];
    this.getUI('frequency')![0].textContent = frequencies[preferences.frequency];
    this.summary.disabled = !preferences.enabled;
    this.updateMessage();
  }

  private get summary() {
    return this.getUI('summary')![0] as HTMLInputElement;
  }

  onChangeSummary() {
    this.updateMessage();
    this.preferences.onSummaryChange?.(this.summary.checked);
  }

  private updateMessage() {
    const { enabled, channel, frequency } = this.preferences;
    const destination = channel === 'email'
      ? 'email would arrive in your inbox'
      : 'notification would appear in your in-app inbox';
    const summary = this.summary.checked ? 'Includes a short summary.' : 'No summary included.';
    const message = enabled
      ? `A ${frequency} ${destination}. ${summary}`
      : 'Notifications are paused. Enable them to change the summary option.';
    this.getUI('message')![0].textContent = message;
  }
}
