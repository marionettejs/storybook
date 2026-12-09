import { defineMain } from 'storybook-marionette-vite/node';
import { definePreview, marionetteStory } from 'storybook-marionette-vite';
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
