import type { View } from 'marionette';
import type { StoryContext } from '@storybook/html-vite';

export declare function marionetteStory<TArgs extends object, TView extends View>(options: {
  create(args: TArgs): TView;
  /** Apply live arg changes to the mounted View; otherwise args are initial-only. */
  update?(view: TView, args: TArgs): void;
}): (args: TArgs, context: Pick<StoryContext, 'canvasElement'> & Partial<Pick<StoryContext, 'abortSignal'>>) => HTMLElement;

export type { Args, ArgTypes, Decorator, Loader, Meta, Parameters, Preview, StoryContext, StoryFn, StoryObj } from '@storybook/html-vite';
export { composeStories, composeStory, definePreview, setProjectAnnotations } from './preview.js';

export { marionetteSource } from './source.js';
