import addonDocs from '@storybook/addon-docs';
import { definePreview } from 'storybook-framework-marionette-vite';

export default definePreview({ addons: [addonDocs()] });
