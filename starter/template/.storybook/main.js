import { defineMain } from 'storybook-marionette-vite/node';

export default defineMain({
  framework: 'storybook-marionette-vite',
  stories: ['../src/**/*.stories.@(js|ts)'],
  addons: ['@storybook/addon-docs', '@storybook/addon-vitest'],
  core: { disableTelemetry: true },
});
