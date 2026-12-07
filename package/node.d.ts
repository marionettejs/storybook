import type { StorybookConfig as HtmlViteConfig } from '@storybook/html-vite/node';

type HtmlFramework = Exclude<HtmlViteConfig['framework'], string>;

export type StorybookConfig = Omit<HtmlViteConfig, 'framework'> & {
  framework: Extract<HtmlViteConfig['framework'], string> | (Omit<HtmlFramework, 'options'> & {
    options: HtmlFramework['options'] & {
      /** Defaults to true when the optional TypeScript peer can be resolved. */
      docgen?: boolean;
    };
  });
};

export declare function defineMain(config: StorybookConfig): StorybookConfig;
