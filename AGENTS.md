# Working on Marionette Storybook

## Start from the real framework

Before writing or reviewing a View, check the installed Marionette version and
read its shipped docs for the APIs in use. Read the relevant source and tests
in this repository. When you need a reference pattern, read the corresponding
examples or specs in the Marionette repository at the matching version. Do not
treat existing demo code as proof that a pattern is idiomatic, or substitute
patterns from another renderer.

## Let Marionette render the UI

- Render state and user-visible text or markup through View templates. Put
  rendering logic in the View that owns that surface; do not use
  `getUI()`/`querySelector()` followed by `textContent` or `innerHTML` as a
  replacement for rendering. Escape dynamic text with the template renderer.
- Use Regions for independently mounted child Views. If only display content
  changes, update the small View that owns it, not the entire parent. Preserve
  stateful inputs, focus, and subscriptions without bypassing the renderer.
- Use Marionette's delegated events and View lifecycle for interaction and
  cleanup. Direct DOM APIs are appropriate for browser-specific work such as
  focus, selection, and syncing a native control property. They are not a
  general mechanism for drawing the UI.
- Register app-wide DataApi and DomApi once at the entry point or in a setup
  module it imports. Use a per-class override only when that class intentionally
  needs a different provider. The Storybook adapter must not pick providers for
  consumers. Keep public View source free of redundant setup; document the
  one-time setup separately.
- Keep examples small and show the actual View implementation in Docs when it
  is what the story teaches. Separate that from the minimum code to mount it.

## Review the source, not just the behavior

A passing interaction test does not establish that the example teaches
Marionette. Before calling a change ready, name the repo or installed examples
that informed it, identify which View renders each changing piece, and review
the diff for manual display writes or child lifecycle code that Regions could
own. Verify the normal Storybook entry point, including the source visitors
see, Control updates, and state retention or teardown as applicable.
