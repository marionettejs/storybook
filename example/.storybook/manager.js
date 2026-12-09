import { createElement, useSyncExternalStore } from 'react';
import { addons, types, useStorybookState } from 'storybook/manager-api';
import { create, useTheme } from 'storybook/theming';

const preferenceKey = 'marionette-storybook-theme';
const dark = window.matchMedia('(prefers-color-scheme: dark)');
const narrow = window.matchMedia('(max-width: 480px)');
const subscribeToWidth = notify => {
  narrow.addEventListener('change', notify);
  return () => narrow.removeEventListener('change', notify);
};
let mode = 'system';
try {
  if (window.localStorage.getItem(preferenceKey) === 'light') mode = 'light';
} catch {
  // The demo can still switch themes when storage is unavailable.
}

function applyTheme() {
  const base = mode === 'system' && dark.matches ? 'dark' : 'light';
  addons.setConfig({
    theme: create({
      base,
      brandTitle: 'Marionette Storybook',
      brandUrl: 'https://github.com/marionettejs/storybook',
      ...(base === 'light' ? { colorSecondary: '#2256a6' } : {}),
    }),
  });
}

applyTheme();
dark.addEventListener('change', () => {
  if (mode === 'system') applyTheme();
});

function ThemePicker() {
  const theme = useTheme();
  const { viewMode } = useStorybookState();
  const compact = useSyncExternalStore(subscribeToWidth, () => narrow.matches);
  // Keep the picker on Start here and Docs, without crowding a phone's story controls.
  if (compact && viewMode === 'story') return null;

  return createElement('select', {
    'aria-label': 'Theme',
    defaultValue: mode,
    style: {
      font: 'inherit',
      color: 'inherit',
      colorScheme: theme.base,
      background: 'transparent',
      border: '1px solid currentColor',
      borderRadius: 4,
      minHeight: 28,
      paddingInline: 4,
    },
    onChange(event) {
      mode = event.currentTarget.value;
      applyTheme();
      try {
        window.localStorage.setItem(preferenceKey, mode);
      } catch {
        // The selected theme still applies for this session.
      }
    },
  },
  createElement('option', { value: 'system' }, 'System'),
  createElement('option', { value: 'light' }, 'Light'));
}

addons.register('marionette-demo-theme', () => {
  addons.add('marionette-demo-theme/mode', {
    title: 'Theme',
    type: types.TOOL,
    render: () => createElement(ThemePicker),
  });
});
