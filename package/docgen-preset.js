import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const supportedTypeScript = '^6.0.3';

export const isDocgenProviderEnabled = async (_previous, { presets }) => {
  const framework = await presets.apply('framework');
  if (framework?.options?.docgen !== true) {return false;}

  let version;
  try {
    ({ version } = require('typescript/package.json'));
  } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND') {throw error;}
    throw new Error(`Marionette Storybook docgen needs TypeScript ${supportedTypeScript}. Install it or remove docgen: true.`, { cause: error });
  }
  // Only opted-in consumers need a supported compiler; this is not an install constraint.
  const match = /^6\.(\d+)\.(\d+)(?:\+[\w.+-]+)?$/.exec(version);
  if (!match || (Number(match[1]) === 0 && Number(match[2]) < 3)) {
    throw new Error(`Marionette Storybook docgen needs TypeScript ${supportedTypeScript}; found ${version}. Install a supported version or remove docgen: true.`);
  }
  return true;
};

export const features = async (existing = {}, options) => {
  if (!(await isDocgenProviderEnabled(undefined, options))) {return existing;}
  return { ...existing, docgenServer: true, componentsManifest: true };
};

export const experimental_docgenProvider = async (existing = [], options) => {
  if (!(await isDocgenProviderEnabled(undefined, options))) {return existing;}
  return [...existing, { moduleSpecifier: fileURLToPath(new URL('./docgen-worker.js', import.meta.url)) }];
};

export const experimental_manifests = async (existing = {}, options) => {
  if (!(await isDocgenProviderEnabled(undefined, options))) {return existing;}
  const configured = await options.presets.apply('features', {});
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
