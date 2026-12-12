import { expect, fn } from 'storybook/test';
import { marionetteStory } from 'storybook-marionette-vite';
import implementation from './status-notice.js?raw';
import { viewDocs } from './public-demo/view-docs.js';

import preview, { inWorkspace } from './.storybook/preview.js';
import { NoticeActions, NoticeHeading, StatusNotice, createNotice, updateNotice } from './status-notice.js';

const subcomponentArgs = new Map([
  [NoticeHeading, { title: { description: 'Heading bound to the notice model.' } }],
  [NoticeActions, { allowAcknowledge: { description: 'Enables acknowledgment in the notice model.' } }],
]);

const defaultArgs = { title: 'Review queue', tone: 'info', pending: 3, allowAcknowledge: true };

function noticeSource(overrides = {}) {
  const attrs = { ...defaultArgs, ...overrides, acknowledged: false };
  const usage = `import { Model } from '@mnjs/data';
import { Region } from 'marionette';
import { StatusNotice } from './status-notice.js';

const model = new Model(${ JSON.stringify(attrs, null, 2) });
const view = new StatusNotice({ model });
view.on('acknowledge', () => console.log('Acknowledged'));

const region = new Region({ el: '#app' });
region.show(view);`;
  return {
    docs: import.meta.env.STORYBOOK_PUBLIC_DEMO
      ? viewDocs(
        'Status Notice shares one model across its Region-owned Views. The acknowledgment event updates that model.',
        'status-notice.js', implementation,
        usage,
      )
      : { source: { code: usage } },
  };
}

const meta = preview.meta({
  title: 'Integration Examples/Status Notice',
  id: 'examples-status-notice',
  component: StatusNotice,
  subcomponents: { NoticeHeading, NoticeActions },
  render: marionetteStory({ create: createNotice, update: updateNotice }),
  tags: ['autodocs'],
  decorators: [inWorkspace],
  parameters: { docs: { ...noticeSource().docs, extractArgTypes: component => subcomponentArgs.get(component) ?? {} } },
  args: {
    ...defaultArgs,
    onAcknowledge: fn(),
  },
  argTypes: {
    title: { control: 'text', description: 'Heading displayed in the notice.' },
    tone: { control: 'inline-radio', options: ['info', 'warning'] },
    pending: { control: { type: 'number', min: 0 } },
    allowAcknowledge: { control: 'boolean' },
    onAcknowledge: { control: false },
  },
});

export const Default = meta.story({
  parameters: { docs: { story: { inline: true } } },
});

const readOnly = { title: 'Review queue (read only)', tone: 'warning', allowAcknowledge: false };

export const Iframed = meta.story({
  name: 'Acknowledgment disabled',
  args: readOnly,
  parameters: { docs: { ...noticeSource(readOnly).docs, story: { inline: false, iframeHeight: '210px' } } },
});

export const Interaction = meta.story({
  args: { title: 'Ready for review', onAcknowledge: fn() },
  parameters: noticeSource({ title: 'Ready for review' }),
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByRole('status', { name: 'Acknowledged' })).toHaveTextContent('No');
    const button = canvas.getByRole('button', { name: 'Acknowledge' });
    if (!args.allowAcknowledge) {
      await expect(button).toBeDisabled();
      await expect(args.onAcknowledge).not.toHaveBeenCalled();
      return;
    }
    await userEvent.click(button);
    await expect(canvas.getByRole('status', { name: 'Acknowledged' })).toHaveTextContent('Yes');
    await expect(args.onAcknowledge).toHaveBeenCalledOnce();
  },
});

Default.test('updates the notice and dispatches the action', async ({ canvas, userEvent, args }) => {
  const button = canvas.getByRole('button', { name: 'Acknowledge' });
  await userEvent.click(button);
  await expect(button).toBeDisabled();
  await expect(args.onAcknowledge).toHaveBeenCalledOnce();
});
