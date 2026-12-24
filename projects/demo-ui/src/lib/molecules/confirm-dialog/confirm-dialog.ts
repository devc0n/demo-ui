import {
  Component,
  effect,
  inject,
  input,
  model,
  output,
  viewChild,
  ElementRef,
} from '@angular/core';
import { _IdGenerator } from '@angular/cdk/a11y';
import type { Variant } from '../../variants';
import { Button } from '../../atoms/button/button';

/**
 * Confirm dialog Molecule (glossary: Confirm dialog): interrupts the page
 * to ask whether an action should go ahead, and resolves as either a
 * confirmation or a cancellation. Purpose-built on the native `<dialog>`
 * element opened modally — inertness of the page behind it, focus
 * containment, Escape handling, the backdrop and focus return on close
 * all come from the platform.
 *
 * The `open` model bridges to showModal()/close() in both directions: the
 * consumer's two-way binding opens and closes the dialog, and every
 * dismissal without confirming writes `open` back to false. Confirming
 * only emits — the consumer closes the dialog when the action has
 * actually succeeded.
 */
@Component({
  selector: 'lib-confirm-dialog',
  imports: [Button],
  styleUrl: './confirm-dialog.css',
  template: `
    <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events -- This (click) detects backdrop dismissals on the platform's ::backdrop scrim, not an interactive control: the backdrop is pointer-only by nature, and every keyboard path (Escape via (cancel), the Cancel and Confirm buttons) already exists. -->
    <dialog
      #dialogRef
      class="lib-confirm-dialog"
      role="alertdialog"
      [attr.aria-labelledby]="headingId"
      [attr.aria-describedby]="messageId"
      (cancel)="cancel()"
      (click)="onDialogClick($event)"
      (close)="onDialogClose()"
    >
      <h2 class="lib-confirm-dialog-heading" [id]="headingId">{{ heading() }}</h2>
      <div class="lib-confirm-dialog-message" [id]="messageId"><ng-content /></div>
      <div class="lib-confirm-dialog-actions">
        <lib-button class="lib-confirm-dialog-cancel" variant="secondary" (click)="cancel()">
          {{ cancelLabel() }}
        </lib-button>
        <lib-button
          class="lib-confirm-dialog-confirm"
          [variant]="confirmVariant()"
          (click)="confirm()"
        >
          {{ confirmLabel() }}
        </lib-button>
      </div>
    </dialog>
  `,
})
export class ConfirmDialog {
  /** The question the dialog asks, rendered as its heading. */
  readonly heading = input.required<string>();

  /** Two-way-bindable open state; the dialog starts closed. */
  readonly open = model(false);

  /** The explicit back-out control's label. Cancel always cancels and
   * cannot be disabled (WAI-ARIA APG), so only its wording is configurable. */
  readonly cancelLabel = input('Cancel');

  /** The forward-action control's label. */
  readonly confirmLabel = input('Confirm');

  /** Visual surface intent of the Confirm button, from the shared Variant
   * union the Button Atom renders. */
  readonly confirmVariant = input<Variant>('default');

  /** Emitted when Confirm is pressed. The dialog stays open: the consumer
   * closes it once the confirmed action has actually succeeded. */
  readonly confirmed = output();

  /** Whether a click on the backdrop cancels. The backdrop is the only
   * optional dismissal: Cancel and Escape always cancel. */
  readonly closeOnBackdrop = input(true);

  /**
   * Id wiring for the dialog's accessible name and description
   * (aria-labelledby/aria-describedby), generated per instance so several
   * dialogs on one page cannot collide.
   */
  protected readonly headingId = inject(_IdGenerator).getId('lib-confirm-dialog-heading-');
  protected readonly messageId = inject(_IdGenerator).getId('lib-confirm-dialog-message-');

  /** Emitted on every dismissal without confirming — Cancel, Escape or a
   * backdrop click. `open` is written to false before the emit. */
  readonly cancelled = output();

  private readonly dialogRef = viewChild<ElementRef<HTMLDialogElement>>('dialogRef');

  constructor() {
    // Consumer → platform: the model's current value drives the native
    // dialog. The open-state guards make the round-trips loop-free — the
    // platform's own close (Escape) and the model's write-back from a
    // dismissal both settle without re-entering.
    effect(() => {
      const dialog = this.dialogRef()?.nativeElement;
      if (dialog === undefined) {
        return;
      }
      if (this.open() && !dialog.open) {
        dialog.showModal();
        // Initial focus always lands on Cancel: the safe way out is the
        // one that takes the most deliberate action (WAI-ARIA APG). The
        // platform's own open-focus behaviour cannot be relied on to pick
        // it, so the component claims focus explicitly.
        const cancel = dialog.querySelector<HTMLButtonElement>('.lib-confirm-dialog-cancel button');
        cancel?.focus();
      } else if (!this.open() && dialog.open) {
        dialog.close();
      }
    });
  }

  /**
   * Platform → consumer sync: when the dialog closes on the platform's own
   * initiative (a browser-level close without a cancel event), the model
   * follows so the two-way binding cannot drift. Never emits: the
   * dismissal paths already emitted through cancel(), and emitting here
   * would double-count them or make a programmatic consumer close look
   * like a cancellation.
   */
  protected onDialogClose(): void {
    this.open.set(false);
  }

  /**
   * Both a backdrop click and a click on the dialog's own padding arrive
   * targeted at the dialog element itself — the ::backdrop scrim is part
   * of the element's box. Only a click landing outside the element's
   * rendered box is a backdrop click; clicks inside it (content, padding)
   * are not dismissals. Backdrop clicks cancel only while `closeOnBackdrop`
   * holds.
   */
  protected onDialogClick(event: MouseEvent): void {
    if (event.target !== event.currentTarget) {
      return;
    }
    const rect = this.dialogRef()?.nativeElement.getBoundingClientRect();
    const outsideBox =
      rect === undefined ||
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom;
    if (!outsideBox) {
      return;
    }
    if (!this.closeOnBackdrop()) {
      return;
    }
    this.cancel();
  }

  /**
   * Cancelling: every dismissal without confirming writes `open` to false
   * — which the bridge above turns into close() on the platform — and
   * emits `cancelled`. Cancel, Escape and a backdrop click (while
   * `closeOnBackdrop` holds) all go through here.
   */
  protected cancel(): void {
    this.open.set(false);
    this.cancelled.emit();
  }

  /**
   * Confirming only emits: the dialog stays open until the consumer writes
   * `open` back to false, so the dialog cannot vanish while the confirmed
   * action is still in flight.
   */
  protected confirm(): void {
    this.confirmed.emit();
  }
}
