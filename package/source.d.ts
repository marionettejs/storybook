import type { Decorator, StoryContext } from '@storybook/html-vite';

export declare function marionetteSource<TArgs extends object = Record<string, unknown>>(
  options: {
    /** PascalCase named export of the Marionette View. */
    view: string;
    /** Import specifier as the user should see it in the displayed source. */
    from: string;
    /** Plain, JSON-compatible option names to include in the example. */
    args: readonly (keyof NoInfer<TArgs> & string)[];
    /** CSS selector for the existing mount node. Defaults to '#app'. */
    mount?: string;
  } | ((args: TArgs) => string)
): {
  parameters: {
    docs: {
      source: {
        type: 'dynamic';
        language: 'javascript';
        transform(source: string, context: StoryContext<TArgs>): string;
      };
    };
  };
  decorators: [Decorator<TArgs>];
};
