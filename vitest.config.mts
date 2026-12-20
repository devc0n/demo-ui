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
  },
});
