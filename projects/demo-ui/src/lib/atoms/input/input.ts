import { Component, input, model } from '@angular/core';

/**
 * Input Atom: the library's text field — the control every form in an
 * application needs. Composes no other library component (glossary: Atom).
 */
@Component({
  selector: 'lib-input',
  styleUrls: ['./input.css'],
  template: `
    <input
      class="lib-input"
      [type]="type()"
      [value]="value()"
      (input)="onInput($event)"
      [attr.aria-label]="label()"
      [attr.placeholder]="placeholder()"
    />
  `,
})
export class Input {
  /**
   * The field's accessible name (ARIA: aria-label). Required, so a field
   * can never render without one — the same mechanism as Icon's name and
   * Link's href: the compiler rejects a consumer that omits it.
   */
  readonly label = input.required<string>();

  /**
   * The hint shown while the field is empty, caller-controlled: null (the
   * default) renders no placeholder attribute, the same null-removal
   * mechanism Link's rel binding uses.
   */
  readonly placeholder = input<string | null>(null);

  /**
   * HTML input type. Defaults to "text" so the field is a plain text
   * control; the caller may opt into "password" — the same defaulted-type
   * mechanism Button uses for its button/submit/reset types.
   */
  readonly type = input<'text' | 'password'>('text');

  /**
   * The field's current text. A model (AGENTS.md mandates model() for
   * two-way state; the AccordionItem isOpen precedent), so consumers bind
   * it with [(value)]="email" and own the state.
   */
  readonly value = model('');

  /**
   * Field → model: every keystroke writes through, so [(value)] bindings
   * observe the user typing. set() (never mutate()); protected, not
   * private, because the template calls it.
   */
  protected onInput(event: Event): void {
    this.value.set((event.target as HTMLInputElement).value);
  }
}
