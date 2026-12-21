export default {
  testRunner: 'vitest',
  vitest: { configFile: 'vitest.config.mts' },
  coverageAnalysis: 'perTest',
  mutate: [
    'projects/demo-ui/src/**/*.ts',
    // The app project (ticket 02) joins the mutation floor: its screens and
    // shell are ordinary TypeScript sources, mutated like the library's. The
    // boot and screen specs are their killers; the bootstrap glue (main.ts)
    // has no test seam and reports as no-coverage, never a survivor.
    'projects/realworld-demo/src/**/*.ts',
    '!projects/demo-ui/src/**/*.spec.ts',
    // Stories are showcased by Storybook, not executed by vitest: mutations in
    // them could never be killed. story-shared.ts is the scaffolding the
    // stories import (same story-only code), so it is excluded for the same
    // reason.
    '!projects/demo-ui/src/**/*.stories.ts',
    '!projects/demo-ui/src/lib/story-shared.ts',
    '!projects/demo-ui/src/public-api.ts',
    '!projects/demo-ui/src/test-setup.ts',
    // The app's specs are killers, never targets — same convention as the
    // library's.
    '!projects/realworld-demo/src/**/*.spec.ts',
  ],
  thresholds: { high: 90, low: 80, break: 80 },
  reporters: ['clear-text', 'progress'],
  incremental: true,
  // GitHub Actions sets CI=true: ignore the incremental file there and re-test everything.
  force: process.env.CI === 'true',
};
