import { addons } from 'storybook/manager-api';
import { create } from 'storybook/theming';

addons.setConfig({
  theme: create({
    base: 'light',
    brandTitle: 'Marionette Storybook',
    brandUrl: 'https://github.com/marionettejs/storybook',
    colorSecondary: '#2256a6',
  }),
});
