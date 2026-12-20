import angular from '@analogjs/vite-plugin-angular';
import { defineConfig } from 'vitest/config';

// The only test config in the repo: `npm test`, `npm run check` and Stryker all use it.
export default defineConfig({
  plugins: [angular({ tsconfig: 'projects/demo-ui/tsconfig.spec.json' })],
  test: {
    globals: true,
    environment: 'jsdom',
    include: ['projects/**/*.spec.ts'],
    setupFiles: ['projects/demo-ui/src/test-setup.ts'],
    // Vitest empties CSS requests by default; specs assert stylesheet
    // contracts (e.g. the Accordion's reduced-motion guard) by importing
    // the CSS as text, so processing must stay on. Component styleUrl
    // sheets are inlined by the Angular plugin and never travel this path.
    css: true,
  },
});
