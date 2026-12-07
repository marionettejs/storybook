import { defineMain } from 'storybook-framework-marionette-vite/node';
export default defineMain({
  stories: ['../*.stories.js', '../docgen/*.stories.ts'],
  addons: ['@storybook/addon-docs', '@storybook/addon-mcp', '@storybook/addon-vitest'],
  core: { disableTelemetry: true },
  framework: 'storybook-framework-marionette-vite',
});
