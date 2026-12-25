import { resolve } from 'node:path';
import angular from '@analogjs/vite-plugin-angular';
import { defineConfig } from 'vitest/config';

// The only test config in the repo: `npm test`, `npm run check` and Stryker all use it.
export default defineConfig({
  plugins: [
    angular({
      // The library's spec program (unchanged): its rootNames carry the library
      // sources and specs.
      tsconfig: 'projects/demo-ui/tsconfig.spec.json',
      // Program membership for the app project: the angular compiler only
      // transforms files that belong to a tsconfig program (see the warning in
      // .storybook/tsconfig.json), so the app's sources join the program here
      // instead of widening the library's tsconfig.
      include: ['projects/realworld-demo/src/**/*.ts'],
    }),
  ],
  resolve: {
    alias: [
      // Vite does not read tsconfig `paths`, so the app's `demo-ui` imports
      // resolve through an explicit alias — to the BUILT artifact, the same
      // file the library package.json's exports map points at (the app
      // consumes the library the way a package consumer does; ticket 02).
      // The exact-match regex keeps `demo-ui/styles` (a Styles entry import,
      // never loaded in jsdom specs) from being caught by the prefix.
      {
        find: /^demo-ui$/,
        replacement: resolve(import.meta.dirname, 'dist/demo-ui/fesm2022/demo-ui.mjs'),
      },
    ],
  },
  test: {
    globals: true,
    environment: 'jsdom',
    include: ['projects/**/*.spec.ts'],
    setupFiles: ['projects/demo-ui/src/test-setup.ts'],
    // Vitest stubs CSS to empty by default; the token-system spec reads stylesheets as `?raw` text.
    css: { include: /\.css\?raw$/ },
  },
});
