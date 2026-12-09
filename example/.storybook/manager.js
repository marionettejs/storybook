import { addons } from 'storybook/manager-api';
import { create } from 'storybook/theming';

const dark = window.matchMedia('(prefers-color-scheme: dark)');

function applySystemTheme() {
  addons.setConfig({
    theme: create({
      base: dark.matches ? 'dark' : 'light',
      brandTitle: 'Marionette Storybook',
      brandUrl: 'https://github.com/marionettejs/storybook',
      ...(dark.matches ? {} : { colorSecondary: '#2256a6' }),
    }),
  });
}

applySystemTheme();
dark.addEventListener('change', applySystemTheme);
