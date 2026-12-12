import { fn } from 'storybook/test';
import { marionetteStory } from 'storybook-marionette-vite';
import { AccordionView } from '../../accordion.js';
import implementation from '../../accordion.js?raw';
import textHelpers from '../../demo-text.js?raw';
import { viewDocs } from '../view-docs.js';

export default {
  title: 'Components/Accordion',
  tags: ['autodocs'],
  render: marionetteStory({
    create({ onToggle, ...options }) {
      const view = new AccordionView(options);
      view.on('toggle', onToggle);
      return view;
    },
    update(view, { heading }) {
      view.setHeading(heading);
    },
  }),
  parameters: {
    docs: viewDocs(
      'A Region owns the CollectionView; the CollectionView owns each disclosure row. The list owns the selected section as observable state. Rows borrow that state, and native buttons handle keyboard activation.',
      'accordion.js', implementation,
      `import { Region } from 'marionette';
import { AccordionView } from './accordion.js';

const accordion = new AccordionView({ heading: 'Delivery & returns', initialOpen: 'shipping' });
accordion.on('toggle', ({ section, expanded }) => console.log(section, expanded));

const region = new Region({ el: '#app' });
region.show(accordion);`,
      [['demo-text.js', textHelpers]],
    ),
  },
  args: { heading: 'Delivery & returns', initialOpen: 'shipping', onToggle: fn() },
  argTypes: {
    initialOpen: { table: { disable: true } },
    onToggle: { table: { disable: true } },
  },
};

export const Default = {};
export const Collapsed = { args: { initialOpen: null } };
