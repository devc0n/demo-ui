import '@angular/compiler';
import { setupTestBed } from '@analogjs/vitest-angular/setup-testbed';
import type { AxeMatchers } from 'vitest-axe';
import * as axeMatchers from 'vitest-axe/matchers';

setupTestBed();
expect.extend(axeMatchers);

// vitest-axe 0.1.0 only augments the legacy `Vi` namespace, so register the types on vitest's own.
/* eslint-disable @typescript-eslint/no-empty-object-type -- empty interfaces are required for declaration merging */
declare module 'vitest' {
  interface Assertion extends AxeMatchers {}
  interface AsymmetricMatchersContaining extends AxeMatchers {}
}
/* eslint-enable @typescript-eslint/no-empty-object-type -- end of declaration merging */
