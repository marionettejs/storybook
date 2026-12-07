import { fileURLToPath } from 'node:url';

export const isDocgenProviderEnabled = async (_previous, { presets }) => {
  const framework = await presets.apply('framework');
  if (framework?.options?.docgen === false) {return false;}
  try {
    import.meta.resolve('typescript');
    return true;
  } catch (error) {
    if (error.code !== 'ERR_MODULE_NOT_FOUND') {throw error;}
    if (framework?.options?.docgen === true) {
      throw new Error('Marionette Storybook docgen needs TypeScript. Install typescript or remove the docgen: true option.', { cause: error });
    }
    return false;
  }
};

export const features = async (existing = {}, options) => {
  if (!(await isDocgenProviderEnabled(undefined, options))) {return existing;}
  return { ...existing, docgenServer: true, componentsManifest: true };
};

export const experimental_docgenProvider = async (existing = [], options) => {
  if (!(await isDocgenProviderEnabled(undefined, options))) {return existing;}
  return [...existing, { moduleSpecifier: fileURLToPath(new URL('./docgen-worker.js', import.meta.url)) }];
};

export const experimental_manifests = async (existing = {}, { presets }) => {
  const configured = await presets.apply('features', {});
  if (!configured.docgenServer || !configured.componentsManifest || existing.components?.meta?.docgen) {
    return existing;
  }
  return {
    ...existing,
    components: {
      v: 0,
      components: {},
      ...existing.components,
      meta: { docgen: 'marionette-typescript', durationMs: 0, ...existing.components?.meta },
    },
  };
};
