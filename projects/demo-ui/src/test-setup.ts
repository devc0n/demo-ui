import '@angular/compiler';
import { setupTestBed } from '@analogjs/vitest-angular/setup-testbed';
import type { AxeMatchers } from 'vitest-axe';
import * as axeMatchers from 'vitest-axe/matchers';

setupTestBed();
expect.extend(axeMatchers);

// jsdom 31 does not implement HTMLDialogElement.showModal()/close() — only
// the `open` content attribute reflects. This minimal stand-in covers the
// two calls the Confirm dialog Molecule makes, mirroring the platform's
// early returns: showModal() marks the dialog open; close() marks it closed
// and fires the `close` event. Escape is exercised in specs by dispatching
// the dialog's `cancel` event; focus management, inertness and the backdrop
// are platform behaviour jsdom cannot prove (verified by hand in Storybook).
if (
  typeof HTMLDialogElement !== 'undefined' &&
  typeof HTMLDialogElement.prototype.showModal !== 'function'
) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement): void {
    if (this.open) {
      return;
    }
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement): void {
    if (!this.open) {
      return;
    }
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
}

// vitest-axe 0.1.0 only augments the legacy `Vi` namespace, so register the types on vitest's own.
/* eslint-disable @typescript-eslint/no-empty-object-type -- empty interfaces are required for declaration merging */
declare module 'vitest' {
  interface Assertion extends AxeMatchers {}
  interface AsymmetricMatchersContaining extends AxeMatchers {}
}
/* eslint-enable @typescript-eslint/no-empty-object-type -- end of declaration merging */
