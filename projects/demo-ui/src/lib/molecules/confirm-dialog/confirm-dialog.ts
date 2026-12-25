import {
  Component,
  computed,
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
 * element opened with `showModal()` — inertness of the page behind it, focus
 * containment, Escape handling, the backdrop and focus return on close
 * all come from the platform.
 *
 * The `open` model bridges to showModal()/close() in both directions: the
 * consumer's two-way binding opens and closes the dialog, and every
 * dismissal without confirming writes `open` back to false. Confirming
 * only emits — the consumer closes the dialog when the action has
 * actually succeeded.
 *
 * The dialog carries the busy and failure states of the action: while
 * `pending` holds, every dismissal is refused and Confirm shows
 * `pendingLabel` in the Button's busy state; a set `error` renders inside
 * the dialog in a `role="alert"` region and Confirm accepts a retry.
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
      (cancel)="onDialogCancel($event)"
      (click)="onDialogClick($event)"
      (close)="onDialogClose()"
    >
      <h2 class="lib-confirm-dialog-heading" [id]="headingId">{{ heading() }}</h2>
      <div class="lib-confirm-dialog-message" [id]="messageId"><ng-content /></div>
      @if (error(); as errorMessage) {
        <p class="lib-confirm-dialog-error" role="alert">{{ errorMessage }}</p>
      }
      <div class="lib-confirm-dialog-actions">
        <lib-button class="lib-confirm-dialog-cancel" variant="secondary" (click)="cancel()">
          {{ cancelLabel() }}
        </lib-button>
        <lib-button
          class="lib-confirm-dialog-confirm"
          [variant]="confirmVariant()"
          [busy]="pending()"
          (click)="confirm()"
        >
          {{ confirmButtonText() }}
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
   * Whether the confirmed action is in flight. While pending holds, every
   * dismissal is ignored — the consumer must see whether the request
   * succeeded before the dialog can go away — and Confirm shows
   * `pendingLabel` in the Button's busy state until the consumer clears
   * it.
   */
  readonly pending = input(false);

  /** The Confirm button's label while the action is in flight. */
  readonly pendingLabel = input('Working…');

  /**
   * The consumer's failure message for the confirmed action, in the API's
   * own words. When set, it renders inside the dialog in a `role="alert"`
   * region — the reason speaks where the choice was made — and Confirm
   * accepts another press as a retry. The consumer clears it when it
   * reopens the dialog or retries; the library only renders it.
   */
  readonly error = input<string | null>(null);

  /**
   * The Confirm button's rendered label: the pending label while the
   * action is in flight, the confirm label otherwise. Derived state, so
   * the two labels can never disagree with `pending`.
   *
   * protected rather than private: this ngc setup does not count template
   * reads toward noUnusedLocals (the same reason as Button's classes()).
   */
  protected readonly confirmButtonText = computed(() =>
    this.pending() ? this.pendingLabel() : this.confirmLabel(),
  );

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
        // it, so the component claims focus explicitly. The Cancel
        // control is found by the text it renders — the label the
        // consumer sees — not by the Button's classes or inner markup,
        // so the molecule keeps no coupling to how the Atom renders.
        // Rendered text stands in for the accessible name only while
        // the two agree: a Button whose name diverges from its text
        // (an aria-label, an icon) would miss this lookup. Equal
        // labels resolve to the Cancel button: it comes first in the
        // dialog's own template.
        //
        // The claim waits for this tick's render: effects run before the
        // views refresh, so a label the consumer changed in the same
        // tick as `open` is not in the DOM yet — the microtask runs once
        // the tick's flush, effects and views alike, has landed. The
        // dialog cannot close in between: a close is either a later
        // tick, or this very write collapsing open back to false — which
        // never reached showModal() at all.
        queueMicrotask(() => {
          const cancel = Array.from(dialog.querySelectorAll('button')).find(
            (button) => button.textContent.trim() === this.cancelLabel().trim(),
          );
          cancel?.focus();
        });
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
   * Escape arrives as the platform's cancel event. While pending, the
   * dismissal is refused — and the platform's own default close must be
   * prevented too, or Escape would close the dialog no matter what the
   * guard in cancel() decides. (jsdom's dialog stand-in does not simulate
   * the platform's default close, so this is verified by hand in
   * Storybook.) When not pending, the event falls through to the regular
   * dismissal.
   */
  protected onDialogCancel(event: Event): void {
    if (this.pending()) {
      event.preventDefault();
      return;
    }
    this.cancel();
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
   *
   * While `pending` holds, the dismissal is refused instead: the consumer
   * must see whether the in-flight action succeeded before the dialog can
   * go away, so nothing is written and nothing is emitted.
   */
  protected cancel(): void {
    if (this.pending()) {
      return;
    }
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
