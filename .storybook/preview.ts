import { definePreview } from '@storybook/angular-vite';
import { withThemeByDataAttribute } from '@storybook/addon-themes';

// The Styles entry: every story sees the whole Design token system.
import '../projects/demo-ui/src/styles/index.css';

const preview = definePreview({
  decorators: [
    // Writes data-theme="light" | "dark" onto <html>; light is the default Theme.
    withThemeByDataAttribute({
      themes: { light: 'light', dark: 'dark' },
      defaultTheme: 'light',
    }),
  ],
});

export default preview;
