export { core } from '@storybook/html-vite/preset';

export function viteFinal(config) {
  const resolve = config.resolve ?? {};
  // Workspace and linked installs should share the application's Marionette runtime.
  return { ...config, resolve: { ...resolve, dedupe: [...new Set([...(resolve.dedupe ?? []), 'marionette'])] } };
}

export { experimental_docgenProvider, experimental_manifests, features, isDocgenProviderEnabled } from './docgen-preset.js';

export { experimental_storyDocsProvider } from './story-docs-preset.js';
