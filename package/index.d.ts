import type { View } from 'marionette';
import type { StoryContext } from '@storybook/html-vite';

export declare function marionetteStory<TArgs extends Record<string, unknown>, TView extends View>(options: {
  create(args: TArgs): TView;
  update?(view: TView, args: TArgs): void;
}): (args: TArgs, context: Pick<StoryContext, 'canvasElement'>) => HTMLElement;
