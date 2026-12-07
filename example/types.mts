import { defineMain } from 'storybook-framework-marionette-vite/node';
import { marionetteStory } from 'storybook-framework-marionette-vite';
import { View } from 'marionette';

declare class MessageView extends View {
  setTitle(title: string): void;
}
const render = marionetteStory({
  create(args: { title: string }) { const view = new MessageView(); view.setTitle(args.title); return view; },
  update(view, args) { view.setTitle(args.title); },
});

render({title:'test'}, {canvasElement:document.body});
// @ts-expect-error -- required story arg stays typed
render({title:123}, {canvasElement:document.body});
defineMain({framework:'storybook-framework-marionette-vite', stories:['../*.stories.js']});
