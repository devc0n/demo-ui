/**
 * Scaffolding shared across the library's Storybook stories: the pieces
 * more than one story would otherwise repeat verbatim — the full variant
 * list, the muted heading style and the dark Theme panel style. Story-only
 * support code; not part of the library's public API surface.
 */

import type { Variant } from './variants';

/** The five surface intents (glossary: Variant), in canonical order. */
export const VARIANTS: readonly Variant[] = [
  'default',
  'secondary',
  'outline',
  'ghost',
  'destructive',
];

/** Muted section-heading style, used above variant groups and theme labels. */
export const headingStyle =
  'margin: 0 0 var(--space-3); font-size: var(--font-size-sm); color: var(--muted-foreground)';

/** Pins a dark Theme panel inside a light-default Storybook page. */
export const darkPanelStyle =
  'background: var(--background); color: var(--foreground); padding: var(--space-5); border-radius: var(--radius-lg)';
