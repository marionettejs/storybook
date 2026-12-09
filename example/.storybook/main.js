import { defineMain } from 'storybook-marionette-vite/node';
export default defineMain({
  stories: ['../*.stories.js', '../docgen/*.stories.ts'],
  addons: ['@storybook/addon-docs', '@storybook/addon-mcp', '@storybook/addon-vitest'],
  core: { disableTelemetry: true },
  framework: { name: 'storybook-marionette-vite', options: { docgen: true } },
});
