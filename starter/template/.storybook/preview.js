import './setup.js';
import addonDocs from '@storybook/addon-docs';
import { definePreview } from 'storybook-marionette-vite';

export default definePreview({ addons: [addonDocs()] });
