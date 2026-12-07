import type { HtmlRenderer } from '@storybook/html-vite';
import type { InferTypes, Preview, PreviewAddonEntry, Story } from 'storybook/internal/csf';
import type { Args, ComponentAnnotations, ComposedStoryFn, ProjectAnnotations, StoryAnnotationsOrFn } from 'storybook/internal/types';

export { setProjectAnnotations } from '@storybook/html';

export declare function definePreview<Addons extends PreviewAddonEntry[] = []>(
  input: ProjectAnnotations<HtmlRenderer> & { addons?: Addons },
): Preview<HtmlRenderer & InferTypes<Addons>>;

type PortableStory<T> =
  T extends { composed: { args: infer TArgs extends Args }; readonly _tag: 'Story' } ? ComposedStoryFn<HtmlRenderer, Partial<TArgs>> :
  T extends StoryAnnotationsOrFn<HtmlRenderer, infer TArgs extends Args> ? ComposedStoryFn<HtmlRenderer, Partial<TArgs>> :
  never;

export declare function composeStory<T extends Story<HtmlRenderer>>(
  story: T,
  meta?: undefined,
  project?: ProjectAnnotations<HtmlRenderer>,
  exportName?: string,
): PortableStory<T>;

export declare function composeStory<TArgs extends Args>(
  story: StoryAnnotationsOrFn<HtmlRenderer, TArgs>,
  meta: ComponentAnnotations<HtmlRenderer, TArgs>,
  project?: ProjectAnnotations<HtmlRenderer>,
  exportName?: string,
): ComposedStoryFn<HtmlRenderer, Partial<TArgs>>;

export declare function composeStories<TModule extends Record<string, unknown>>(
  module: TModule,
  project?: ProjectAnnotations<HtmlRenderer>,
): { [K in Exclude<keyof TModule, 'default' | '__esModule' | '__namedExportsOrder'> as PortableStory<TModule[K]> extends never ? never : K]: PortableStory<TModule[K]> };
