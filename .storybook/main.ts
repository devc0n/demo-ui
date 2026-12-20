import type { StorybookConfig } from '@storybook/angular-vite';

const config: StorybookConfig = {
  // Globs are relative to this folder.
  stories: ['../projects/demo-ui/src/**/*.stories.ts'],
  // Autodocs ships with Storybook core; a11y and themes are addons.
  addons: ['@storybook/addon-a11y', '@storybook/addon-themes'],
  framework: '@storybook/angular-vite',
};

export default config;
