import { afterRenderEffect, signal } from '@angular/core';
import { ApiTransportError } from './session/api-transport';

/**
 * The scaffolding a deletion-by-confirmation rides on, shared by the
 * screens that retract (tickets 04 and 05): the press's button
 * remembered for the focus return, the owed landing the after-render
 * effect spends once the dialog is gone, the in-flight and failure
 * states the dialog's pending and error mirror, and the refusal's one
 * sentence. What a confirmed DELETE does on success stays the
 * consumer's own story — only the scaffolding is shared.
 *
 * A plain factory, not a service: each screen builds its own flow in
 * its own injection context, and no state crosses screens.
 */
export function createDeleteFlow(options: {
  /** The noun the refusal speaks — the glossary's own word for what the
   * confirmed DELETE destroys: an Article, a Comment. */
  subject: 'Article' | 'Comment';
  /** Where focus lands once a successful retraction has taken the
   * pressed control away with what it deleted; called when the owed
   * landing is spent. Omitted when success owes no landing — a deleted
   * Article's author lands home instead. */
  landingOnSuccess?: () => HTMLElement | null;
}) {
  const subject = options.subject;

  /** The Delete control's button the press landed on: where focus
   * returns when the user cancels — their place on the page, never
   * dropped. */
  const pressed = signal<HTMLElement | null>(null);

  /** Whether a DELETE travels: the dialog's pending state mirrors it,
   * refusing every dismissal until the API answers. */
  const inFlight = signal(false);

  /** The words of a refused retraction, or null while none is owed:
   * the dialog speaks them in its alert region, where the retry lives. */
  const failure = signal<string | null>(null);

  /** Where focus owes a landing once the dialog is gone: the pressed
   * Delete control on a cancellation, the consumer's success target on
   * a success. The effect below spends it — after-render hooks run
   * after the dialog has actually closed (change detection runs first
   * in the tick), so the landing target is never inert behind the open
   * dialog. */
  const owedLanding = signal<'cancel' | 'success' | null>(null);

  // The focus landing, spent once: the dialog is gone by the time this
  // runs, so whichever target it names is focusable.
  afterRenderEffect(() => {
    const owed = owedLanding();
    if (owed === null) {
      return;
    }
    owedLanding.set(null);
    const landing = owed === 'success' ? options.landingOnSuccess?.() : pressed();
    landing?.focus();
  });

  return {
    /** The dialog's in-flight state, for the template's pending mirror. */
    inFlight,

    /** The words of a refused retraction, for the template's error mirror. */
    failure,

    /** The ask's opening move: the pressed Delete control is
     * remembered — a cancellation returns focus to it — and any
     * refusal the last attempt spoke goes with the closed dialog.
     *
     * The press is read from the event's currentTarget: the host the
     * listener sits on, the element the click bubbles through. A real
     * browser's click targets the inner native button, so reading the
     * event's target instead would look for a button inside the button
     * and remember nothing. */
    ask(event: Event): void {
      const button = (event.currentTarget as HTMLElement | null)?.querySelector('button');
      if (button instanceof HTMLElement) {
        pressed.set(button);
      }
      failure.set(null);
    },

    /** The cancelled choice: nothing traveled, the failure owed goes
     * away, and the focus landing is owed to the pressed control — the
     * user keeps their place on the page. */
    cancel(): void {
      failure.set(null);
      owedLanding.set('cancel');
    },

    /** The confirmed choice's gate and opening: a press while a DELETE
     * travels is refused — the retraction travels once — else the
     * travel begins: any owed refusal goes and the in-flight state
     * rises. False when the press was refused; the caller travels
     * nothing. */
    begin(): boolean {
      if (inFlight()) {
        return false;
      }
      failure.set(null);
      inFlight.set(true);
      return true;
    },

    /** The retraction succeeded: the pressed control went away with
     * what it deleted, so the owed landing names the consumer's own
     * success target. */
    succeed(): void {
      owedLanding.set('success');
    },

    /** A refused retraction speaks inside the dialog — where the choice
     * was made: the API's own words when it gave them, one honest
     * sentence when it did not. */
    speakRefusal(error: unknown): void {
      if (error instanceof ApiTransportError && error.failures.length > 0) {
        failure.set(error.failures[0]?.message ?? `The ${subject} could not be deleted.`);
      } else {
        failure.set(`The ${subject} could not be deleted. Try again.`);
      }
    },

    /** The travel ends, accepted or refused: the in-flight state falls
     * and the dialog can be dismissed again. */
    end(): void {
      inFlight.set(false);
    },
  };
}
