import { afterEach, describe, expect, it, vi } from 'vitest';
import { DomApi, Region, View } from 'marionette';
import { marionetteStory } from 'storybook-marionette-vite';

const canvases = [];

function fixture() {
  const destroyed = vi.fn();
  const TestView = View.extend({
    template: () => '<p>Alive</p>',
    onDestroy: destroyed,
  });
  const create = vi.fn(() => new TestView());
  const update = vi.fn();
  const abort = new AbortController();
  const canvasElement = document.createElement('div');
  document.body.append(canvasElement);
  canvases.push(canvasElement);
  return { abort, canvasElement, create, destroyed, update };
}

afterEach(async () => {
  for (const canvas of canvases.splice(0)) {canvas.remove();}
  await Promise.resolve();
});

it('leaves the consumer’s default DOM provider alone', () => {
  const { canvasElement, create } = fixture();
  const render = marionetteStory({ create });
  canvasElement.append(render({}, { canvasElement }));

  expect(View.prototype.Dom.setContents).toBe(DomApi.setContents);
  expect(Region.prototype.Dom.detachContents).toBe(DomApi.detachContents);
  expect(canvasElement.querySelector('p')?.textContent).toBe('Alive');
});

describe('render abort lifetime', () => {
  it('destroys once while connected, ignores stale updates and stays dead when reinserted', async () => {
    const { abort, canvasElement, create, destroyed, update } = fixture();
    const render = marionetteStory({ create, update });
    const context = { canvasElement, abortSignal: abort.signal };
    const host = render({}, context);
    canvasElement.append(host);

    abort.abort();
    expect(host.isConnected).toBe(true);
    expect(host.textContent).toBe('');
    expect(destroyed).toHaveBeenCalledTimes(1);

    canvasElement.append(render({ changed: true }, context));
    await Promise.resolve();
    expect(create).toHaveBeenCalledTimes(1);
    expect(update).not.toHaveBeenCalled();
    expect(destroyed).toHaveBeenCalledTimes(1);
  });

  it('preserves a same-turn move and observes abort after a real disconnect and remount', async () => {
    const { abort, canvasElement, create, destroyed } = fixture();
    const render = marionetteStory({ create });
    const host = render({}, { canvasElement, abortSignal: abort.signal });
    canvasElement.append(host);
    const wrapper = document.createElement('div');
    canvasElement.append(wrapper);
    wrapper.append(host);
    await Promise.resolve();
    expect(create).toHaveBeenCalledTimes(1);
    expect(destroyed).not.toHaveBeenCalled();

    host.remove();
    await Promise.resolve();
    expect(destroyed).toHaveBeenCalledTimes(1);

    wrapper.append(host);
    expect(create).toHaveBeenCalledTimes(2);
    abort.abort();
    expect(destroyed).toHaveBeenCalledTimes(2);
  });

  it('aborts before queued disconnect cleanup without destroying twice', async () => {
    const { abort, canvasElement, create, destroyed } = fixture();
    const render = marionetteStory({ create });
    const host = render({}, { canvasElement, abortSignal: abort.signal });
    canvasElement.append(host);
    host.remove();
    abort.abort();
    expect(destroyed).toHaveBeenCalledTimes(1);
    await Promise.resolve();
    expect(destroyed).toHaveBeenCalledTimes(1);
  });

  it('does not mount for a signal already aborted before connect', () => {
    const { abort, canvasElement, create } = fixture();
    const render = marionetteStory({ create });
    const host = render({}, { canvasElement, abortSignal: abort.signal });
    abort.abort();
    canvasElement.append(host);
    expect(create).not.toHaveBeenCalled();
  });

  it('finishes Region ownership before destroying a View whose attach hook aborts', () => {
    const { abort, canvasElement, create, destroyed } = fixture();
    const render = marionetteStory({ create() {
      const view = create();
      view.on('attach', () => abort.abort());
      return view;
    } });
    const host = render({}, { canvasElement, abortSignal: abort.signal });
    canvasElement.append(host);
    expect(abort.signal.aborted).toBe(true);
    expect(destroyed).toHaveBeenCalledTimes(1);
    expect(host.textContent).toBe('');
  });

  it('destroys the returned View when create aborts synchronously', () => {
    const { abort, canvasElement, create, destroyed } = fixture();
    const render = marionetteStory({ create() {
      abort.abort();
      return create();
    } });
    const host = render({}, { canvasElement, abortSignal: abort.signal });
    canvasElement.append(host);
    expect(destroyed).toHaveBeenCalledTimes(1);
    expect(host.textContent).toBe('');
  });
});
