import { defineMain } from 'storybook-marionette-vite/node';
import { definePreview, marionetteSource, marionetteStory } from 'storybook-marionette-vite';
import { definePreview as defineFrameworkPreview } from 'storybook-marionette-vite/preview.js';
import { View } from 'marionette';

declare class MessageView extends View {
  setTitle(title: string): void;
}
interface MessageArgs { title: string }
const render = marionetteStory({
  create(args: MessageArgs) { const view = new MessageView(); view.setTitle(args.title); return view; },
  update(view, args) { view.setTitle(args.title); },
});

render({title:'test'}, {canvasElement:document.body});
// @ts-expect-error -- required story arg stays typed
render({title:123}, {canvasElement:document.body});
defineMain({framework:'storybook-marionette-vite', stories:['../*.stories.js']});

defineMain({
  framework: { name: 'storybook-marionette-vite', options: { docgen: false } },
  stories: ['../*.stories.js'],
});

const preview = defineFrameworkPreview({ addons: [] });
definePreview({ addons: [] });
const meta = preview.type<{ args: { title: string } }>().meta({
  title: 'Typed CSF4',
  render,
});
meta.story({ args: { title: 'hello' } });
// @ts-expect-error -- fluent stories retain the View factory's arg contract
meta.story({ args: { title: 123 } });

const source = marionetteSource<MessageArgs>({ view: 'MessageView', from: './message.js', args: ['title'] });
preview.type<{ args: MessageArgs }>().meta({ title: 'Source example', render, ...source });
const recipe = marionetteSource<MessageArgs>((args) => {
  const title: string = args.title;
  // @ts-expect-error -- recipe must retain typed args
  args.missing;
  return title;
});
preview.type<{ args: MessageArgs }>().meta({ title: 'Typed recipe', render, ...recipe });
// @ts-expect-error -- declared args must refer to existing keys
marionetteSource<MessageArgs>({ view: 'MessageView', from: './message.js', args: ['missing'] });
// @ts-expect-error -- primitives are not story args
marionetteSource<string>(() => 'example');
marionetteSource({ view: 'MessageView', from: './message.js', args: ['title', 'active'] });

// Omitted generics retain the previous Record fallback for recipe callbacks.
marionetteSource(args => String(args.title));
const inferred = marionetteSource({ view: 'MessageView', from: './message.js', args: ['title'] });
const inferredMeta: import('storybook-marionette-vite').Meta = { title: 'Inferred', ...inferred };

// Recipe callbacks can still infer an explicitly annotated args type.
const inferredRecipe = marionetteSource((args: MessageArgs) => args.title);
preview.type<{ args: MessageArgs }>().meta({ title: 'Inferred recipe', render, ...inferredRecipe });
marionetteSource(args => {
  // @ts-expect-error -- unannotated recipe values default to unknown, not any
  return args.title.toUpperCase();
});
