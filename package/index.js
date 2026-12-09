import { Region } from 'marionette';

export { composeStories, composeStory, definePreview, setProjectAnnotations } from './preview.js';

const tag = 'marionette-vite-storybook-host';
// Keep the registry marker stable across package renames in a live preview.
const hostType = Symbol.for('storybook-framework-marionette-vite.host');

// The browser tells us when each HTML story's host is actually inserted or
// removed. In particular, Region.show must not run in the detached render callback.
function createHost(document) {
  const { customElements, HTMLElement } = document.defaultView;
  const existing = customElements.get(tag);
  if (existing && !existing[hostType]) {throw new Error(`Cannot mount a Marionette story: <${ tag }> is already registered.`);}
  if (!existing) {
    customElements.define(tag, class extends HTMLElement {
      static [hostType] = true;

      connectedCallback() {
        this.mountStory?.();
      }

      disconnectedCallback() {
        // A decorator may move the same host into a new wrapper during render.
        queueMicrotask(() => {
          if (this.isConnected) {return;}
          try {
            this.unmountStory?.();
          } catch (error) {
            reportTeardownError(error);
          }
        });
      }
    });
  }
  return document.createElement(tag);
}

function reportTeardownError(error) {
  console.error('Could not tear down a Marionette story:', error);
}

export function marionetteStory({ create, update }) {
  // Controls reuse the same node; independent Docs canvases never share a View.
  const hosts = new WeakMap();

  return (args, { canvasElement, abortSignal }) => {
    let host = hosts.get(canvasElement);
    // Storybook aborts the preceding render when Reload deliberately remounts.
    if (!host || host.storySignal?.aborted) {
      host = createHost(canvasElement.ownerDocument);
      host.storySignal = abortSignal;
      let region;
      let view;
      let attempted = false;
      host.mountStory = () => {
        if (attempted) {return;}
        attempted = true;
        host.replaceChildren();
        try {
          view = create(host.args);
          region = new Region({ el: host });
          region.show(view);
        } catch (error) {
          try {
            host.unmountStory();
          } catch (cleanupError) {
            reportTeardownError(cleanupError);
          }
          attempted = true;
          // Custom-element callbacks cannot throw back into Storybook's renderer.
          const alert = host.ownerDocument.createElement('p');
          alert.setAttribute('role', 'alert');
          alert.textContent = `Could not mount the story: ${ error instanceof Error ? error.message : String(error) }`;
          host.replaceChildren(alert);
          const window = host.ownerDocument.defaultView;
          if (window?.reportError) {
            window.reportError(error);
          } else {
            console.error(error);
          }
        }
      };
      host.unmountStory = () => {
        const mounted = region;
        const child = view;
        region = view = undefined;
        attempted = false;
        try {
          mounted?.destroy();
        } finally {
          // A failing show() may not have transferred View ownership to the Region.
          if (child && !child.isDestroyed()) {child.destroy();}
        }
      };
      host.updateStory = next => {
        const previous = host.args;
        host.args = next;
        if (view) {
          update?.(view, next);
        } else if (host.isConnected && next !== previous) {
          attempted = false;
          host.mountStory();
        }
      };
      hosts.set(canvasElement, host);
    }

    host.updateStory(args);
    return host;
  };
}

export { marionetteSource } from './source.js';
