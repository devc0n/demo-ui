import { Component, computed, input } from '@angular/core';

/**
 * The icon names this library ships — a typed union, so a name outside it
 * fails the type check at compile time.
 */
export type IconName =
  | 'chevron-down'
  | 'chevron-up'
  | 'check'
  | 'x'
  | 'plus'
  | 'minus'
  | 'search'
  | 'arrow-right'
  | 'triangle-alert'
  | 'external-link'
  | 'sun'
  | 'moon';

/**
 * Hand-rolled lucide-style stroke geometry: 24×24 viewBox, stroke-only
 * paths, no external icon dependency. Every icon is a list of path `d`
 * strings; the circular glyphs (search, sun) are written as two
 * semicircular arcs so the whole set shares one shape.
 */
const ICON_GEOMETRY: Record<IconName, readonly string[]> = {
  'chevron-down': ['M6 9l6 6 6-6'],
  'chevron-up': ['M6 15l6-6 6 6'],
  check: ['M4 12l5 5L20 6'],
  x: ['M6 6l12 12', 'M18 6L6 18'],
  plus: ['M5 12h14', 'M12 5v14'],
  minus: ['M5 12h14'],
  search: ['M11 3a8 8 0 1 0 0 16a8 8 0 1 0 0-16Z', 'm21 21-4.3-4.3'],
  'arrow-right': ['M5 12h14', 'm12 5 7 7-7 7'],
  'triangle-alert': ['M12 4l9 15H3Z', 'M12 9v4', 'M12 16h.01'],
  'external-link': ['M21 12v9H3V3h9', 'M15 3h6v6', 'm10 14 11-11'],
  // The Theme toggle's two glyphs (ticket 03): lucide's sun/moon, with the
  // sun's circle transcribed as arcs — the same shape search already uses.
  sun: [
    'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8Z',
    'M12 2v2',
    'M12 20v2',
    'm4.93 4.93 1.41 1.41',
    'm17.66 17.66 1.41 1.41',
    'M2 12h2',
    'M20 12h2',
    'm6.34 17.66-1.41 1.41',
    'm19.07 4.93-1.41 1.41',
  ],
  moon: [
    'M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401',
  ],
};

/**
 * Icon Atom: renders one icon as inline SVG. Decorative by default — the
 * svg is aria-hidden because meaningful icons in this library are paired
 * with visible text. Colour comes from the surrounding text via
 * currentColor; size comes from the --lib-icon-size Component-tier token.
 */
@Component({
  selector: 'lib-icon',
  template: `
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      [style.width]="'var(--lib-icon-size)'"
      [style.height]="'var(--lib-icon-size)'"
    >
      @for (d of paths(); track d) {
        <path [attr.d]="d" />
      }
    </svg>
  `,
})
export class Icon {
  readonly name = input.required<IconName>();

  /**
   * The path geometry for the selected icon, one `d` string per path.
   *
   * protected rather than private: this ngc setup validates template
   * expressions but does not count template reads toward noUnusedLocals,
   * so a private member bound only in the template fails typecheck.
   */
  protected readonly paths = computed(() => ICON_GEOMETRY[this.name()]);
}
