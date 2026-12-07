import { expect, fn } from 'storybook/test';
import { marionetteStory } from 'storybook-framework-marionette-vite';

import preview, { inWorkspace } from './.storybook/preview.js';
import { NoticeActions, NoticeHeading, StatusNotice, createNotice, updateNotice } from './status-notice.js';

const subcomponentArgs = new Map([
  [NoticeHeading, { title: { description: 'Heading bound to the notice model.' } }],
  [NoticeActions, { allowAcknowledge: { description: 'Enables acknowledgment in the notice model.' } }],
]);

const meta = preview.meta({
  title: 'Examples/Status Notice',
  component: StatusNotice,
  subcomponents: { NoticeHeading, NoticeActions },
  render: marionetteStory({ create: createNotice, update: updateNotice }),
  tags: ['autodocs'],
  decorators: [inWorkspace],
  parameters: { docs: { extractArgTypes: component => subcomponentArgs.get(component) ?? {} } },
  args: {
    title: 'Review queue',
    tone: 'info',
    pending: 3,
    allowAcknowledge: true,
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

export const Iframed = meta.story({
  args: { title: 'Separate preview', tone: 'warning', allowAcknowledge: false },
  parameters: { docs: { story: { inline: false, iframeHeight: '180px' } } },
});

export const Interaction = meta.story({
  args: { title: 'Ready for review', onAcknowledge: fn() },
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByRole('status', { name: 'Acknowledged' })).toHaveTextContent('No');
    await userEvent.click(canvas.getByRole('button', { name: 'Acknowledge' }));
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
