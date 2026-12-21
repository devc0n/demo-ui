import { Component, computed, model } from '@angular/core';
import { Button, Icon } from 'demo-ui';

/**
 * The two Themes (glossary: Theme): light applies with no Theme attribute at
 * all; dark activates via data-theme="dark" on an ancestor element. The
 * values mirror the Semantic tier's override selector, so the shell can map
 * the Theme straight onto the attribute with no translation table.
 */
export type Theme = 'light' | 'dark';

/**
 * The Theme toggle (ticket 03): a library Button whose glyph and label name
 * the Theme a click switches TO — moon and "Dark theme" while light, sun and
 * "Light theme" while dark. The icon is decorative (the Icon atom is
 * aria-hidden); the visible label carries the accessible name, and the
 * native button is keyboard-operable: focusable, activated by Enter/Space.
 *
 * Two-way bound with model(), so the shell owns the Theme state and the
 * toggle never keeps a copy that could drift from it.
 */
@Component({
  selector: 'rw-theme-toggle',
  imports: [Button, Icon],
  template: `
    <lib-button variant="ghost" (click)="toggle()">
      <lib-icon [name]="icon()" />
      {{ label() }}
    </lib-button>
  `,
})
export class ThemeToggle {
  /** The Theme the shell renders; two-way bound — the shell owns the state. */
  readonly theme = model<Theme>('light');

  /**
   * The glyph of the Theme a click switches to — moon toward dark, sun toward
   * light — derived from the bound Theme, so icon and label can never drift
   * from it.
   */
  protected readonly icon = computed(() => (this.theme() === 'dark' ? 'sun' : 'moon'));

  /** The button's visible text — and its accessible name — names the target Theme. */
  protected readonly label = computed(() =>
    this.theme() === 'dark' ? 'Light theme' : 'Dark theme',
  );

  /** Flips the bound Theme; the shell's wrapper attribute follows. */
  protected toggle(): void {
    this.theme.update((theme) => (theme === 'dark' ? 'light' : 'dark'));
  }
}
