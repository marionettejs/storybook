import { defineMain } from 'storybook-framework-marionette-vite/node';

export default defineMain({
  framework: 'storybook-framework-marionette-vite',
  stories: ['../src/**/*.stories.@(js|ts)'],
  addons: ['@storybook/addon-docs', '@storybook/addon-vitest'],
  core: { disableTelemetry: true },
});
