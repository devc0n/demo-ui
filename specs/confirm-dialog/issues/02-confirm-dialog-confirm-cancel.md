---
title: 02 — Confirm dialog: confirm and cancel
labels: [ready-for-agent]
status: closed
created: 2026-12-23
---

Part of the [Confirm dialog](../../confirm-dialog.md) spec.

## What to build

The Confirm dialog Molecule, built on the native `<dialog>` opened with `showModal()`.

- **Binding:** a consumer binds `[(open)]`, sets `heading`, projects a message, and listens to `(confirmed)` and `(cancelled)`.
- **Optional inputs:** `confirmLabel` (default "Confirm"), `cancelLabel` (default "Cancel"), `confirmVariant` (default `default`) and `closeOnBackdrop` (default `true`).
- **Cancelling:** Cancel and Escape always cancel. A backdrop click cancels unless `closeOnBackdrop` is false. Cancelling sets `open` to false and emits `cancelled`.
- **Confirming:** only emits `confirmed`; the dialog stays open.
- **Focus and role:** focus starts on Cancel. The dialog is an `alertdialog` named by the heading and described by the message.
- **Packaging:** exported from the library and shown in Storybook.

## Acceptance criteria

- [ ] Setting `open` to true opens the dialog; setting it to false closes it
- [ ] Cancel, Escape and a backdrop click each close the dialog, set `open` to false and emit `cancelled`
- [ ] With `closeOnBackdrop` false, a backdrop click does nothing
- [ ] Confirm emits `confirmed` and leaves the dialog open
- [ ] Focus lands on Cancel when the dialog opens
- [ ] The dialog has role `alertdialog`, named by the heading and described by the message
- [ ] Label and Variant inputs apply, and their defaults hold
- [ ] Surface and backdrop styling come only from Design tokens; contrast verified by hand in both Themes
- [ ] The shared test setup stubs `showModal()`/`close()` for jsdom; Escape is tested via the `cancel` event
- [ ] The spec drives the dialog through a consumer test host and asserts zero axe violations
- [ ] Inertness of the page behind and focus containment verified by hand in Storybook
- [ ] Exported from the library's public API, with a Storybook story
- [ ] `npm run check` passes

## Blocked by

None (can start immediately)
