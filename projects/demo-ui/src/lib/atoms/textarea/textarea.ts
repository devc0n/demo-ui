import { Component, inject, input, model } from '@angular/core';
import { _IdGenerator } from '@angular/cdk/a11y';

/**
 * Textarea Atom: the multi-line text primitive the article-writing screens
 * demand (RealWorld spec: the editor's markdown body). Styled exclusively
 * through Design tokens (ADR 0001) — Component-tier knobs in textarea.css
 * that default to Semantic values, so retuning touches tokens alone and
 * both Themes work with zero component-specific rules.
 *
 * Accessibility: the textarea's accessible name comes from an explicit
 * label association — the rendered <label for> points at the textarea's id
 * (generated the way the Accordion item's header id is), so the field
 * always has an accessible name and clicking the label focuses the field.
 * The label is required, so the compiler rejects a Textarea that could
 * never be named (the same mechanism as Icon's name and Link's href).
 */
@Component({
  selector: 'lib-textarea',
  styleUrls: ['./textarea.css'],
  template: `
    <label class="lib-textarea-label" [for]="fieldId">{{ label() }}</label>
    <textarea
      class="lib-textarea"
      [id]="fieldId"
      [value]="value()"
      [attr.placeholder]="placeholder()"
      [disabled]="disabled()"
      (input)="onInput($event)"
    ></textarea>
  `,
})
export class Textarea {
  /**
   * The field's visible label, rendered as the <label> that names the
   * textarea. Required, so a Textarea can never render without an
   * accessible name.
   */
  readonly label = input.required<string>();

  /**
   * The field's current text, two-way: consumers bind [(value)] to their
   * own signal and see every edit (the editor's markdown body lives here).
   */
  readonly value = model('');

  /**
   * The hint shown inside the empty field (shadcn's placeholder idiom).
   * Null by default, so a Textarea that needs no hint carries no
   * placeholder attribute at all — the same optional-input precedent as
   * Link's href.
   */
  readonly placeholder = input<string | null>(null);

  /**
   * Deactivates the field: renders the disabled attribute, which both makes
   * the textarea non-interactive and keys the muted CSS pair (the Button
   * disabled precedent).
   */
  readonly disabled = input(false);

  /**
   * The textarea's element id: the label points at it (for/id association),
   * generated uniquely the way the Accordion item's header id is.
   *
   * protected rather than private/public: this ngc setup validates template
   * expressions but does not count template reads toward noUnusedLocals, and
   * the id is an internal detail consumers never touch.
   */
  protected readonly fieldId = inject(_IdGenerator).getId('lib-textarea-');

  /**
   * Mirrors typed text back into the two-way value model, so consumers'
   * bindings see every keystroke.
   */
  protected onInput(event: Event): void {
    this.value.set((event.target as HTMLTextAreaElement).value);
  }
}
