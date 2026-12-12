# Marionette examples

Open a View to see its implementation or the story to see how Storybook updates it.

| Example | View | Story |
| --- | --- | --- |
| Notification Preferences | [notification-preferences.ts](components/notification-preferences.ts) | [Controls inferred from types](components/notification-preferences.stories.ts) |
| Draft Editor | [draft-editor.js](../draft-editor.js) | [Save and restore](../draft-editor.stories.js) |
| Button | [button.js](components/button.js) | [Variants and events](components/button.stories.js) |
| Accordion | [accordion.js](../accordion.js) | [Shared selection](components/accordion.stories.js) |

For a standalone example, put the View, [setup.js](../.storybook/setup.js)
and the entry point from **Mount the View** in one folder. Draft Editor and
Accordion also need [demo-text.js](../demo-text.js) in that folder. The Button
preview wrapper is optional. The [preview stylesheet](../.storybook/preview.css)
provides the demo styling.
