import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { getComponentIdFromEntry, getStoryImportPathFromEntry, STORY_FILE_TEST_REGEXP } from 'storybook/internal/common';
import { storyNameFromExport } from 'storybook/internal/csf';
import { authoredSource, createStoryArgsResolver, extractStoryJSDocInfo, loadCsf } from 'storybook/internal/csf-tools';
import { isDocgenProviderEnabled } from './docgen-preset.js';

function readStoryDocs({ entry }) {
  const path = getStoryImportPathFromEntry(entry);
  if (!path || !STORY_FILE_TEST_REGEXP.test(path)) {return;}
  const fileName = resolve(path);
  const title = entry.title || 'Story';
  const csf = loadCsf(readFileSync(fileName, 'utf8'), { makeTitle: () => title, fileName }).parse();
  const resolver = createStoryArgsResolver(csf);
  return {
    id: getComponentIdFromEntry(entry),
    name: csf._meta?.component || title.split('/').at(-1),
    path,
    stories: Object.fromEntries(Object.entries(csf._stories).map(([exportName, story]) => {
      const docs = extractStoryJSDocInfo(csf._storyStatements[exportName], csf.editor);
      const source = authoredSource(resolver.resolve(exportName), resolver.ctx);
      return [story.id, {
        id: story.id,
        name: story.name ?? storyNameFromExport(exportName),
        ...docs,
        ...(source.kind === 'code' ? { snippet: source.code } : {}),
      }];
    })),
  };
}

export async function experimental_storyDocsProvider(next, options) {
  if (!(await isDocgenProviderEnabled(undefined, options))) {return next;}
  return {
    ...next,
    async extract(input) {
      const downstream = await next.extract(input);
      let ours;
      try {
        ours = readStoryDocs(input);
      } catch {
        return downstream;
      }
      if (!downstream || !ours) {return downstream ?? ours;}
      return {
        ...ours,
        ...downstream,
        stories: {
          ...ours.stories,
          ...downstream.stories,
        },
      };
    },
  };
}
