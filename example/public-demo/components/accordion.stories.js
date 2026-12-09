import { fn } from 'storybook/test';
import { marionetteSource, marionetteStory } from 'storybook-marionette-vite';
import { AccordionView } from './accordion.js';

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
  ...marionetteSource(({ heading, initialOpen }) => `import { Region } from 'marionette';
import { AccordionView } from './accordion.js';

const accordion = new AccordionView(${ JSON.stringify({ heading, initialOpen }, null, 2) });
accordion.on('toggle', ({ section, expanded }) => console.log(section, expanded));

const region = new Region({ el: '#app' });
region.show(accordion);`),
  args: { heading: 'Delivery & returns', initialOpen: 'shipping', onToggle: fn() },
  argTypes: {
    initialOpen: { table: { disable: true } },
    onToggle: { table: { disable: true } },
  },
};

export const Default = {};
export const Collapsed = { args: { initialOpen: null } };
