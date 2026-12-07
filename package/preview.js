import { setProjectAnnotations } from '@storybook/html';
import * as htmlRenderer from '@storybook/html/entry-preview';
import { definePreview as defineBasePreview } from 'storybook/internal/csf';
import {
  composeConfigs,
  composeStories as composeBaseStories,
  composeStory as composeBaseStory,
  getCsfFactoryAnnotations,
} from 'storybook/preview-api';

export { setProjectAnnotations };

export function definePreview({ addons = [], ...annotations }) {
  return defineBasePreview({ ...annotations, addons: [htmlRenderer, ...addons] });
}

export function composeStory(story, meta, project, exportName) {
  const annotations = getCsfFactoryAnnotations(story, meta, project);
  if (!annotations.meta) {throw new TypeError('A CSF3 story needs its default meta export.');}
  const preview = annotations.preview && project && annotations.preview !== project
    ? composeConfigs([annotations.preview, project])
    : annotations.preview ?? project;
  return composeBaseStory(
    annotations.story,
    { ...annotations.meta },
    preview,
    globalThis.globalProjectAnnotations ?? htmlRenderer,
    exportName,
  );
}

export function composeStories(module, project) {
  return composeBaseStories(module, project, (_story, meta, config, name) =>
    composeStory(module[name], meta, config, name));
}
