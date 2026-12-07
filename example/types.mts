import { defineMain } from 'storybook-framework-marionette-vite/node';
import { definePreview, marionetteStory } from 'storybook-framework-marionette-vite';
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
defineMain({framework:'storybook-framework-marionette-vite', stories:['../*.stories.js']});

defineMain({
  framework: { name: 'storybook-framework-marionette-vite', options: { docgen: false } },
  stories: ['../*.stories.js'],
});

const preview = definePreview({ addons: [] });
const meta = preview.type<{ args: { title: string } }>().meta({
  title: 'Typed CSF4',
  render,
});
meta.story({ args: { title: 'hello' } });
// @ts-expect-error -- fluent stories retain the View factory's arg contract
meta.story({ args: { title: 123 } });
