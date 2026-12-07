import type { StorybookConfig as HtmlViteConfig } from '@storybook/html-vite/node';

type HtmlFramework = Exclude<HtmlViteConfig['framework'], string>;

export type StorybookConfig = Omit<HtmlViteConfig, 'framework'> & {
  framework: Extract<HtmlViteConfig['framework'], string> | (Omit<HtmlFramework, 'options'> & {
    options: HtmlFramework['options'] & {
      /** Opt in to experimental docgen. Requires TypeScript ^6.0.3. */
      docgen?: boolean;
    };
  });
};

export declare function defineMain(config: StorybookConfig): StorybookConfig;
