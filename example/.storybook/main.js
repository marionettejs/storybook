import { defineMain } from 'storybook-marionette-vite/node';

const publicDemo = process.env.STORYBOOK_PUBLIC_DEMO === '1';

export default defineMain({
  // Toolbar globals rebuild inline Docs canvases, discarding edits in those Views.
  ...(publicDemo ? { features: { backgrounds: false, outline: false } } : {}),
  // Ship only the curated examples. The ordinary CI build still includes
  // intentional mount failures and the dedicated portable testing stories.
  stories: publicDemo
    ? [
      '../public-demo/Overview.mdx',
      '../public-demo/components/button.stories.js',
      '../public-demo/components/accordion.stories.js',
      '../draft-editor.stories.js',
      '../public-demo/components/notification-preferences.stories.ts',
    ]
    : ['../*.stories.js', '../docgen/*.stories.ts'],
  viteFinal: config => ({
    ...config,
    define: { ...config.define, 'import.meta.env.STORYBOOK_PUBLIC_DEMO': JSON.stringify(publicDemo) },
  }),
  addons: ['@storybook/addon-docs', '@storybook/addon-mcp', '@storybook/addon-vitest'],
  core: { disableTelemetry: true },
  framework: { name: 'storybook-marionette-vite', options: { docgen: true } },
});
