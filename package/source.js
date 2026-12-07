import { emitTransformCode, useEffect } from 'storybook/preview-api';

function serializeArgs(args, keys) {
  return JSON.stringify(Object.fromEntries(keys
    .filter((key) => Object.hasOwn(args, key) && args[key] !== undefined)
    .map((key) => [key, args[key]])), (key, value) => {
    if (key === '__proto__' || typeof value === 'function' || typeof value === 'symbol' ||
      typeof value === 'bigint' || typeof value === 'undefined' ||
      (typeof value === 'number' && (!Number.isFinite(value) || Object.is(value, -0)))) {
      throw new TypeError('The selected args cannot be represented as JavaScript JSON literals');
    }
    return value;
  }, 2);
}

function viewSource({ view, from, args: keys, mount = '#app' }) {
  if (!/^[A-Z][\w$]*$/u.test(view)) {
    throw new TypeError('Expected a PascalCase named View export');
  }
  return (args) => `import { Region } from 'marionette';
import { ${view} } from ${JSON.stringify(from)};

const view = new ${view}(${serializeArgs(args, keys)});
const region = new Region({ el: ${JSON.stringify(mount)} });
region.show(view);`;
}

/**
 * Generate Docs/Code panel usage from a declared View import or an author recipe.
 * Only opt-in stories receive this decorator; unrelated HTML stories are unaffected.
 */
export function marionetteSource(options) {
  const renderSource = typeof options === 'function' ? options : viewSource(options);
  const transform = (source, { args, parameters }) => {
    try {
      return renderSource(args);
    } catch {
      return parameters.docs?.source?.originalSource ?? source;
    }
  };
  return {
    parameters: {
      docs: { source: { type: 'dynamic', language: 'javascript', transform } },
    },
    decorators: [(story, context) => {
      const content = story();
      useEffect(() => {
        const source = context.parameters.docs?.source;
        if (!source || source.code !== undefined || source?.type === 'code') return;
        // HTML's decorator only re-emits when the returned markup changes.
        // A reused Marionette View needs a fresh snippet on an args update too.
        void emitTransformCode(source.originalSource || ' ', context);
      });
      return content;
    }],
  };
}
