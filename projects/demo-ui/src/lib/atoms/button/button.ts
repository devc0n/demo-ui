import { Component, computed, input } from '@angular/core';
import type { Variant } from '../../variants';

/**
 * Surface intent of a Button, following the shadcn variant system. The Link
 * Atom (ticket 04) reuses this variant set on an anchor.
 */
export type ButtonVariant = Variant;

/** Density of a Button. */
export type ButtonSize = 'sm' | 'md' | 'lg';

@Component({
  selector: 'lib-button',
  styleUrls: ['./button.css', '../surfaces.css'],
  template: `
    <button [class]="classes()" [type]="type()" [disabled]="disabled()">
      <ng-content />
    </button>
  `,
})
export class Button {
  /** Visual surface intent; "default" is the shadcn primary button. */
  readonly variant = input<ButtonVariant>('default');

  /** Density; "md" is the shadcn default size. */
  readonly size = input<ButtonSize>('md');

  /**
   * Renders the button non-interactive (via the disabled attribute) and
   * de-emphasised (via the muted token pair in button.css).
   */
  readonly disabled = input(false);

  /**
   * HTML button type. Defaults to "button" so the Button can never
   * accidentally submit a form; the caller may opt into "submit"/"reset".
   */
  readonly type = input<'button' | 'submit' | 'reset'>('button');

  /**
   * Class bindings computed from the inputs (never ngClass, per the lint
   * rules): the base class plus one variant and one size class, each styled
   * by the Component-tier Design tokens in button.css.
   *
   * protected rather than private: this ngc setup validates template
   * expressions but does not count template reads toward noUnusedLocals,
   * so a private member bound only in the template fails typecheck.
   */
  protected readonly classes = computed(
    () => `lib-button lib-button-${this.variant()} lib-button-${this.size()}`,
  );
}
