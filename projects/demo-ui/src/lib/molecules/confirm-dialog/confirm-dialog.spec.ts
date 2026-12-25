import { Component, model, signal, Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { axe } from 'vitest-axe';
import { ConfirmDialog } from './confirm-dialog';
import type { Variant } from '../../variants';

/**
 * Consumer template: proves the molecule works the way consumers write it —
 * heading set as an input, the message projected as content, open state
 * driven by two-way `model()` bindings and both outcomes observed through
 * the emitted events, so every state change (in either direction) is
 * observable from outside.
 */
@Component({
  imports: [ConfirmDialog],
  template: `
    <lib-confirm-dialog
      heading="Delete comment?"
      [(open)]="open"
      (confirmed)="onConfirmed()"
      (cancelled)="onCancelled()"
    >
      This can't be undone.
    </lib-confirm-dialog>
  `,
})
class ConfirmDialogTestHost {
  readonly open = model(false);
  readonly confirmedCount = signal(0);
  readonly cancelledCount = signal(0);

  onConfirmed(): void {
    this.confirmedCount.update((count) => count + 1);
  }

  onCancelled(): void {
    this.cancelledCount.update((count) => count + 1);
  }
}

/**
 * The configurable surface: every optional input bound from host state, so
 * the spec can drive each one from outside. The minimal host above covers
 * the defaults by NOT binding them.
 */
@Component({
  imports: [ConfirmDialog],
  template: `
    <lib-confirm-dialog
      heading="Delete comment?"
      [(open)]="open"
      [confirmLabel]="confirmLabel()"
      [cancelLabel]="cancelLabel()"
      [confirmVariant]="confirmVariant()"
      [closeOnBackdrop]="closeOnBackdrop()"
      (confirmed)="onConfirmed()"
      (cancelled)="onCancelled()"
    >
      This can't be undone.
    </lib-confirm-dialog>
  `,
})
class ConfiguredConfirmDialogHost {
  readonly open = model(false);
  readonly confirmLabel = signal('Confirm');
  readonly cancelLabel = signal('Cancel');
  readonly confirmVariant = signal<Variant>('default');
  readonly closeOnBackdrop = signal(true);
  readonly confirmedCount = signal(0);
  readonly cancelledCount = signal(0);

  onConfirmed(): void {
    this.confirmedCount.update((count) => count + 1);
  }

  onCancelled(): void {
    this.cancelledCount.update((count) => count + 1);
  }
}

/**
 * The pre-opened consumer: `open` starts true, so the bridge must open
 * the dialog during the very first render — the model is the source of
 * truth from the first frame, not only after a later write.
 */
@Component({
  imports: [ConfirmDialog],
  template: `
    <lib-confirm-dialog heading="Delete comment?" [(open)]="open">
      This can't be undone.
    </lib-confirm-dialog>
  `,
})
class PreOpenedConfirmDialogHost {
  readonly open = model(true);
}

/**
 * The consumer that never binds `open`: the closed default is the
 * component's own contract, not an accident of the binding — rendering
 * the dialog without touching `open` at all must still leave it closed.
 */
@Component({
  imports: [ConfirmDialog],
  template: `
    <lib-confirm-dialog heading="Delete comment?"> This can't be undone. </lib-confirm-dialog>
  `,
})
class UnboundConfirmDialogHost {}

/**
 * The consumer carrying an in-flight action: `pending` and `error` bound
 * from host state, driven from outside like the app will. `pendingLabel`
 * is deliberately NOT bound — its default ("Working…") is the component's
 * own contract.
 */
@Component({
  imports: [ConfirmDialog],
  template: `
    <lib-confirm-dialog
      heading="Delete comment?"
      [(open)]="open"
      [pending]="pending()"
      [error]="error()"
      (confirmed)="onConfirmed()"
      (cancelled)="onCancelled()"
    >
      This can't be undone.
    </lib-confirm-dialog>
  `,
})
class BusyAndErrorConfirmDialogHost {
  readonly open = model(false);
  readonly pending = signal(false);
  readonly error = signal<string | null>(null);
  readonly confirmedCount = signal(0);
  readonly cancelledCount = signal(0);

  onConfirmed(): void {
    this.confirmedCount.update((count) => count + 1);
  }

  onCancelled(): void {
    this.cancelledCount.update((count) => count + 1);
  }
}

describe('Confirm dialog molecule', () => {
  let fixture: ComponentFixture<ConfirmDialogTestHost>;
  let host: ConfirmDialogTestHost;
  let root: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConfirmDialogTestHost],
    }).compileComponents();

    fixture = TestBed.createComponent(ConfirmDialogTestHost);
    host = fixture.componentInstance;
    root = fixture.nativeElement as HTMLElement;
    // jsdom only focuses elements connected to a document, so the fixture
    // must live in the document for focus assertions to be meaningful.
    document.body.appendChild(root);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => {
    root.remove();
  });

  function requireElement(parent: ParentNode, selector: string, what: string): Element {
    const el = parent.querySelector(selector);
    if (el === null) {
      throw new Error(`Expected the molecule to render ${what}`);
    }
    return el;
  }

  function cancelButton(): HTMLButtonElement {
    return requireElement(
      root,
      'lib-confirm-dialog .lib-confirm-dialog-cancel button',
      'a cancel button',
    ) as HTMLButtonElement;
  }

  function confirmButton(): HTMLButtonElement {
    return requireElement(
      root,
      'lib-confirm-dialog .lib-confirm-dialog-confirm button',
      'a confirm button',
    ) as HTMLButtonElement;
  }

  /**
   * One factory for the specs' extra fixtures: the consumer component is
   * created, connected to the document — jsdom only focuses elements
   * connected to a document, so focus assertions stay meaningful — and
   * settled before the test drives it. Callers remove the root when done.
   */
  async function createHost<T>(
    component: Type<T>,
  ): Promise<{ fixture: ComponentFixture<T>; host: T; root: HTMLElement }> {
    const fixture = TestBed.createComponent(component);
    const host = fixture.componentInstance;
    const root = fixture.nativeElement as HTMLElement;
    document.body.appendChild(root);
    fixture.detectChanges();
    await fixture.whenStable();
    return { fixture, host, root };
  }

  function dialogOf(target: ParentNode): HTMLDialogElement {
    return requireElement(
      target,
      'lib-confirm-dialog dialog',
      'a dialog element',
    ) as HTMLDialogElement;
  }

  describe('open state', () => {
    it('starts closed: the dialog renders without the open attribute', () => {
      expect(dialogOf(root).open).toBe(false);
      expect(dialogOf(root).hasAttribute('open')).toBe(false);
    });

    it('shows the dialog when open becomes true', async () => {
      host.open.set(true);
      await fixture.whenStable();
      expect(dialogOf(root).open).toBe(true);
      expect(dialogOf(root).hasAttribute('open')).toBe(true);
    });

    it('hides the dialog again when open goes back to false', async () => {
      host.open.set(true);
      await fixture.whenStable();
      host.open.set(false);
      await fixture.whenStable();
      expect(dialogOf(root).open).toBe(false);
      expect(dialogOf(root).hasAttribute('open')).toBe(false);
    });

    // A platform-side close (no cancel event) must not leave the model
    // claiming the dialog is open — and must not look like a cancellation.
    it('follows a platform-side close without cancelling', async () => {
      host.open.set(true);
      await fixture.whenStable();
      dialogOf(root).close();
      await fixture.whenStable();
      expect(host.open()).toBe(false);
      expect(host.cancelledCount()).toBe(0);
      expect(host.confirmedCount()).toBe(0);
    });

    // The model is the source of truth from the first frame: a dialog the
    // consumer creates already open must open during the very
    // first render, not wait for a later write to `open`.
    it('opens when the consumer creates it already open', async () => {
      const preOpenedFixture = TestBed.createComponent(PreOpenedConfirmDialogHost);
      await preOpenedFixture.whenStable();
      const preOpenedDialog = requireElement(
        preOpenedFixture.nativeElement as HTMLElement,
        'lib-confirm-dialog dialog',
        'a dialog element',
      ) as HTMLDialogElement;
      expect(preOpenedDialog.open).toBe(true);
      expect(preOpenedDialog.hasAttribute('open')).toBe(true);
    });

    // The closed default belongs to the component, not the binding: a
    // consumer that renders the dialog without an `open` binding at all
    // still gets a closed dialog.
    it('starts closed when the consumer never binds open', async () => {
      const unboundFixture = TestBed.createComponent(UnboundConfirmDialogHost);
      await unboundFixture.whenStable();
      const unboundDialog = requireElement(
        unboundFixture.nativeElement as HTMLElement,
        'lib-confirm-dialog dialog',
        'a dialog element',
      ) as HTMLDialogElement;
      expect(unboundDialog.open).toBe(false);
      expect(unboundDialog.hasAttribute('open')).toBe(false);
    });
  });

  describe('rendering', () => {
    it('renders the heading and the projected message', () => {
      expect(
        requireElement(
          root,
          'lib-confirm-dialog .lib-confirm-dialog-heading',
          'a heading',
        ).textContent.trim(),
      ).toBe('Delete comment?');
      expect(
        requireElement(
          root,
          'lib-confirm-dialog .lib-confirm-dialog-message',
          'a message region',
        ).textContent.trim(),
      ).toBe("This can't be undone.");
    });

    it('renders the default action labels and the default Confirm variant', () => {
      expect(cancelButton().textContent.trim()).toBe('Cancel');
      expect(confirmButton().textContent.trim()).toBe('Confirm');
      expect(confirmButton().classList.contains('lib-button-default')).toBe(true);
    });

    // The busy and failure states default to off: with `pending` and
    // `error` unbound, Confirm is not busy and no alert region renders.
    it('renders no busy state and no alert region by default', () => {
      expect(confirmButton().hasAttribute('aria-busy')).toBe(false);
      expect(dialogOf(root).querySelector('[role="alert"]')).toBeNull();
    });
  });

  describe('cancel', () => {
    it('closes the dialog and emits cancelled when Cancel is pressed', async () => {
      host.open.set(true);
      await fixture.whenStable();
      cancelButton().click();
      await fixture.whenStable();
      // The dismissal writes the model back through the two-way binding…
      expect(host.open()).toBe(false);
      // …and the platform follows the model.
      expect(dialogOf(root).open).toBe(false);
      expect(host.cancelledCount()).toBe(1);
      expect(host.confirmedCount()).toBe(0);
    });

    // jsdom does not synthesize Escape — the platform's cancel event is
    // dispatched directly, the way a browser would deliver it.
    it('closes the dialog and emits cancelled when the platform cancels (Escape)', async () => {
      host.open.set(true);
      await fixture.whenStable();
      dialogOf(root).dispatchEvent(new Event('cancel'));
      await fixture.whenStable();
      expect(host.open()).toBe(false);
      expect(dialogOf(root).open).toBe(false);
      expect(host.cancelledCount()).toBe(1);
      expect(host.confirmedCount()).toBe(0);
    });

    // The platform closes the dialog after firing cancel; the model must
    // not count that second event as another cancellation.
    it('emits cancelled exactly once when the platform follows cancel with its close event', async () => {
      host.open.set(true);
      await fixture.whenStable();
      dialogOf(root).dispatchEvent(new Event('cancel'));
      dialogOf(root).dispatchEvent(new Event('close'));
      await fixture.whenStable();
      expect(host.cancelledCount()).toBe(1);
      expect(host.confirmedCount()).toBe(0);
    });
  });

  describe('confirm', () => {
    it('emits confirmed and keeps the dialog open when Confirm is pressed', async () => {
      host.open.set(true);
      await fixture.whenStable();
      confirmButton().click();
      await fixture.whenStable();
      expect(host.confirmedCount()).toBe(1);
      expect(host.cancelledCount()).toBe(0);
      // Confirming is not a dismissal: the consumer closes the dialog
      // itself, once the confirmed action has actually succeeded.
      expect(host.open()).toBe(true);
      expect(dialogOf(root).open).toBe(true);
    });
  });

  describe('pending state', () => {
    it('ignores Cancel while pending: the dialog stays open and emits nothing', async () => {
      const {
        fixture: busy,
        host: busyHost,
        root: busyRoot,
      } = await createHost(BusyAndErrorConfirmDialogHost);
      const busyDialog = dialogOf(busyRoot);

      busyHost.open.set(true);
      busyHost.pending.set(true);
      await busy.whenStable();

      const cancel = requireElement(
        busyRoot,
        'lib-confirm-dialog .lib-confirm-dialog-cancel button',
        'a cancel button',
      ) as HTMLButtonElement;
      cancel.click();
      await busy.whenStable();

      // The dismissal is refused while the action is in flight: the
      // consumer must see whether the request succeeded before the dialog
      // can go away.
      expect(busyHost.open()).toBe(true);
      expect(busyDialog.open).toBe(true);
      expect(busyHost.cancelledCount()).toBe(0);
      expect(busyHost.confirmedCount()).toBe(0);

      busyRoot.remove();
    });

    // jsdom does not synthesize Escape — the platform's cancel event is
    // dispatched directly, the way a browser would deliver it. In a real
    // browser the platform also closes the dialog after the cancel event
    // unless the event is prevented, so refusing the default is part of
    // the contract: the dialog must stay open while pending.
    it("ignores the platform's cancel (Escape) while pending", async () => {
      const {
        fixture: busy,
        host: busyHost,
        root: busyRoot,
      } = await createHost(BusyAndErrorConfirmDialogHost);
      const busyDialog = dialogOf(busyRoot);

      busyHost.open.set(true);
      busyHost.pending.set(true);
      await busy.whenStable();

      const cancelEvent = new Event('cancel', { cancelable: true });
      busyDialog.dispatchEvent(cancelEvent);
      await busy.whenStable();

      expect(cancelEvent.defaultPrevented).toBe(true);
      expect(busyHost.open()).toBe(true);
      expect(busyDialog.open).toBe(true);
      expect(busyHost.cancelledCount()).toBe(0);
      expect(busyHost.confirmedCount()).toBe(0);

      busyRoot.remove();
    });

    // A backdrop click arrives as a click targeted at the dialog element
    // itself; a non-zero coordinate reads as outside its degenerate
    // (unlaid-out) box — the same steering the backdrop tests above use.
    it('ignores a backdrop click while pending', async () => {
      const {
        fixture: busy,
        host: busyHost,
        root: busyRoot,
      } = await createHost(BusyAndErrorConfirmDialogHost);
      const busyDialog = dialogOf(busyRoot);

      busyHost.open.set(true);
      busyHost.pending.set(true);
      await busy.whenStable();

      busyDialog.dispatchEvent(new MouseEvent('click', { clientX: 10, clientY: 10 }));
      await busy.whenStable();

      expect(busyHost.open()).toBe(true);
      expect(busyDialog.open).toBe(true);
      expect(busyHost.cancelledCount()).toBe(0);
      expect(busyHost.confirmedCount()).toBe(0);

      busyRoot.remove();
    });

    // The busy Button keeps focus (no disabled attribute), so a keyboard
    // user waiting on the request is never dropped to the page behind.
    it('shows the pending label on a busy Confirm button that keeps focus', async () => {
      const {
        fixture: busy,
        host: busyHost,
        root: busyRoot,
      } = await createHost(BusyAndErrorConfirmDialogHost);

      busyHost.open.set(true);
      await busy.whenStable();

      const confirmButton = requireElement(
        busyRoot,
        'lib-confirm-dialog .lib-confirm-dialog-confirm button',
        'a confirm button',
      ) as HTMLButtonElement;
      confirmButton.focus();
      expect(document.activeElement).toBe(confirmButton);

      busyHost.pending.set(true);
      await busy.whenStable();

      // The pending label replaces the confirm label…
      expect(confirmButton.textContent.trim()).toBe('Working…');
      // …the Button is busy (aria-busy exposed, never natively disabled)…
      expect(confirmButton.getAttribute('aria-busy')).toBe('true');
      expect(confirmButton.hasAttribute('disabled')).toBe(false);
      // …and the focused Button keeps its focus through the transition.
      expect(document.activeElement).toBe(confirmButton);

      busyRoot.remove();
    });

    // The in-flight request is the consumer's; a second press must not
    // fire it twice. The busy Button refuses activation until pending
    // clears.
    it('emits nothing when Confirm is pressed while pending', async () => {
      const {
        fixture: busy,
        host: busyHost,
        root: busyRoot,
      } = await createHost(BusyAndErrorConfirmDialogHost);

      busyHost.open.set(true);
      busyHost.pending.set(true);
      await busy.whenStable();

      const confirmButton = requireElement(
        busyRoot,
        'lib-confirm-dialog .lib-confirm-dialog-confirm button',
        'a confirm button',
      ) as HTMLButtonElement;
      confirmButton.click();
      await busy.whenStable();

      expect(busyHost.confirmedCount()).toBe(0);
      expect(busyHost.cancelledCount()).toBe(0);
      expect(busyHost.open()).toBe(true);

      busyRoot.remove();
    });
  });

  describe('error state', () => {
    // A refused action explains itself inside the dialog, in the place the
    // choice was made — announced to screen readers as an alert.
    it('renders the error inside the dialog in a role="alert" region', async () => {
      const {
        fixture: busy,
        host: busyHost,
        root: busyRoot,
      } = await createHost(BusyAndErrorConfirmDialogHost);

      busyHost.open.set(true);
      busyHost.error.set('The server refused the deletion: this comment anchors a locked thread.');
      await busy.whenStable();

      const alert = requireElement(dialogOf(busyRoot), '[role="alert"]', 'an alert region');
      expect(alert.textContent.trim()).toBe(
        'The server refused the deletion: this comment anchors a locked thread.',
      );

      busyRoot.remove();
    });

    // The default is no error: with `error` unset, the dialog renders no
    // alert region at all.
    it('renders no alert region while no error is set', async () => {
      const {
        fixture: busy,
        host: busyHost,
        root: busyRoot,
      } = await createHost(BusyAndErrorConfirmDialogHost);

      busyHost.open.set(true);
      await busy.whenStable();

      expect(dialogOf(busyRoot).querySelector('[role="alert"]')).toBeNull();

      busyRoot.remove();
    });

    // The retry path: the first press confirms, the request fails (the
    // consumer sets the error and clears pending), and a second press is
    // accepted — one more click, not the whole flow.
    it('accepts a retry after an error once pending clears: Confirm emits confirmed again', async () => {
      const {
        fixture: busy,
        host: busyHost,
        root: busyRoot,
      } = await createHost(BusyAndErrorConfirmDialogHost);
      const busyDialog = dialogOf(busyRoot);
      const confirmButton = requireElement(
        busyRoot,
        'lib-confirm-dialog .lib-confirm-dialog-confirm button',
        'a confirm button',
      ) as HTMLButtonElement;

      busyHost.open.set(true);
      await busy.whenStable();

      // The first press fires the action…
      confirmButton.click();
      await busy.whenStable();
      expect(busyHost.confirmedCount()).toBe(1);

      // …the action goes in flight…
      busyHost.pending.set(true);
      await busy.whenStable();
      confirmButton.click();
      await busy.whenStable();
      // …and a second press while in flight fires nothing.
      expect(busyHost.confirmedCount()).toBe(1);

      // The request fails: the consumer records the error and clears
      // pending. Confirm accepts the retry.
      busyHost.error.set('The server refused the deletion.');
      busyHost.pending.set(false);
      await busy.whenStable();
      confirmButton.click();
      await busy.whenStable();

      expect(busyHost.confirmedCount()).toBe(2);
      // Confirmation never closes the dialog: the consumer owns that.
      expect(busyHost.open()).toBe(true);
      expect(busyDialog.open).toBe(true);

      busyRoot.remove();
    });
  });

  describe('backdrop dismissal', () => {
    // The platform's backdrop (::backdrop) is part of the dialog element's
    // box: a backdrop click arrives as a click targeted at the dialog
    // element itself. jsdom has no ::backdrop and no layout — every box
    // degenerates to 0×0 at the origin — so the tests steer the
    // component's box-based detection through click coordinates: the
    // origin reads as inside the box (content, padding), any non-zero
    // coordinate as outside it (the backdrop).
    function backdropClick(): void {
      dialogOf(root).dispatchEvent(new MouseEvent('click', { clientX: 10, clientY: 10 }));
    }

    function contentClick(): void {
      // bubbles, the way a real click on projected content reaches the
      // dialog's listener — targeted at the inner element.
      requireElement(
        root,
        'lib-confirm-dialog .lib-confirm-dialog-message',
        'a message region',
      ).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }

    it('cancels on a backdrop click by default', async () => {
      host.open.set(true);
      await fixture.whenStable();
      backdropClick();
      await fixture.whenStable();
      expect(host.open()).toBe(false);
      expect(dialogOf(root).open).toBe(false);
      expect(host.cancelledCount()).toBe(1);
      expect(host.confirmedCount()).toBe(0);
    });

    it('ignores a backdrop click while closeOnBackdrop is false', async () => {
      const {
        fixture: configured,
        host: configuredHost,
        root: configuredRoot,
      } = await createHost(ConfiguredConfirmDialogHost);
      const configuredDialog = requireElement(
        configuredRoot,
        'lib-confirm-dialog dialog',
        'a dialog element',
      ) as HTMLDialogElement;

      configuredHost.open.set(true);
      configuredHost.closeOnBackdrop.set(false);
      await configured.whenStable();

      // Outside the (degenerate) box, like the backdropClick helper.
      configuredDialog.dispatchEvent(new MouseEvent('click', { clientX: 10, clientY: 10 }));
      await configured.whenStable();

      expect(configuredHost.open()).toBe(true);
      expect(configuredDialog.open).toBe(true);
      expect(configuredHost.cancelledCount()).toBe(0);
      expect(configuredHost.confirmedCount()).toBe(0);

      configuredRoot.remove();
    });

    it('never cancels on a click inside the dialog content', async () => {
      host.open.set(true);
      await fixture.whenStable();
      contentClick();
      await fixture.whenStable();
      expect(host.open()).toBe(true);
      expect(dialogOf(root).open).toBe(true);
      expect(host.cancelledCount()).toBe(0);
      expect(host.confirmedCount()).toBe(0);
    });

    // The dialog's own padding also targets the dialog element, exactly
    // like a backdrop click does. A click inside the box is not a
    // dismissal: only clicks outside it are. (A bare MouseEvent carries
    // no coordinates — the origin — which reads as inside the box.)
    it('never cancels on a click inside the dialog box (its padding)', async () => {
      host.open.set(true);
      await fixture.whenStable();
      dialogOf(root).dispatchEvent(new MouseEvent('click'));
      await fixture.whenStable();
      expect(host.open()).toBe(true);
      expect(dialogOf(root).open).toBe(true);
      expect(host.cancelledCount()).toBe(0);
      expect(host.confirmedCount()).toBe(0);
    });
  });

  describe('configurable surface', () => {
    it('renders the labels and the Confirm variant from the inputs', async () => {
      const {
        fixture: configured,
        host: configuredHost,
        root: configuredRoot,
      } = await createHost(ConfiguredConfirmDialogHost);

      configuredHost.confirmLabel.set('Delete it');
      configuredHost.cancelLabel.set('Never mind');
      configuredHost.confirmVariant.set('destructive');
      configuredHost.open.set(true);
      await configured.whenStable();

      const confirm = requireElement(
        configuredRoot,
        'lib-confirm-dialog .lib-confirm-dialog-confirm button',
        'a confirm button',
      );
      const cancel = requireElement(
        configuredRoot,
        'lib-confirm-dialog .lib-confirm-dialog-cancel button',
        'a cancel button',
      );

      expect(confirm.textContent.trim()).toBe('Delete it');
      expect(cancel.textContent.trim()).toBe('Never mind');
      expect(confirm.classList.contains('lib-button-destructive')).toBe(true);

      // The open dialog's initial focus lands on the Cancel control the
      // consumer named — the lookup follows the label, not a name baked
      // into the component.
      expect(document.activeElement).toBe(cancel);

      configuredRoot.remove();
    });
  });

  describe('dialog semantics', () => {
    it('is an alertdialog labelled by its heading and described by its message', () => {
      const dialogElement = dialogOf(root);
      expect(dialogElement.getAttribute('role')).toBe('alertdialog');
      const labelledBy = dialogElement.getAttribute('aria-labelledby');
      const describedBy = dialogElement.getAttribute('aria-describedby');
      if (labelledBy === null || describedBy === null) {
        throw new Error('Expected the dialog to be labelled and described');
      }
      const heading = requireElement(root, `[id="${labelledBy}"]`, 'the labelled heading element');
      const message = requireElement(
        root,
        `[id="${describedBy}"]`,
        'the described message element',
      );
      expect(heading.textContent.trim()).toBe('Delete comment?');
      expect(message.textContent.trim()).toContain("This can't be undone.");
      // The ids carry the library's namespace, so dialogs — and other
      // libraries' ids — on one page cannot collide.
      expect(heading.id).toContain('lib-confirm-dialog-heading-');
      expect(message.id).toContain('lib-confirm-dialog-message-');
    });

    // The two outcome controls are the dialog's whole control surface:
    // there is no close (×) affordance to mis-press instead of confirming.
    it('offers exactly the two outcome controls and no close control', () => {
      expect(dialogOf(root).querySelectorAll('button')).toHaveLength(2);
    });
  });

  describe('focus', () => {
    it('moves initial focus to the Cancel button when the dialog opens', async () => {
      host.open.set(true);
      await fixture.whenStable();
      expect(document.activeElement).toBe(cancelButton());
    });
  });

  describe('accessibility', () => {
    it('has no axe violations', async () => {
      expect(await axe(root)).toHaveNoViolations();
    });

    // The busy and failure states add rendered surface of their own — a
    // busy Confirm button and a role="alert" error region — and must
    // stay clean on their own, not only in the default rendering.
    it('has no axe violations while pending with an error', async () => {
      const {
        fixture: busy,
        host: busyHost,
        root: busyRoot,
      } = await createHost(BusyAndErrorConfirmDialogHost);

      busyHost.open.set(true);
      busyHost.pending.set(true);
      busyHost.error.set('The server refused the deletion.');
      await busy.whenStable();

      expect(await axe(busyRoot)).toHaveNoViolations();

      busyRoot.remove();
    });
  });
});
