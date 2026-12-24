---
title: 03 — Confirm dialog: busy and error states
labels: [ready-for-agent]
status: closed
created: 2026-12-23
---

Part of the [Confirm dialog](../../confirm-dialog.md) spec.

## What to build

The Confirm dialog carries an action that takes time.

- **Pending:** while `pending` is true, Cancel, Escape and the backdrop all do nothing, and Confirm shows `pendingLabel` (default "Working…") in the Button busy state, keeping focus.
- **Error:** when `error` holds a message, it renders inside the dialog in a `role="alert"` region, and Confirm accepts another press as a retry.
- **Closing:** confirmation never closes the dialog by itself; the consumer closes it on success.

## Acceptance criteria

- [ ] While pending, Cancel, Escape and a backdrop click leave the dialog open and emit nothing
- [ ] While pending, Confirm shows `pendingLabel`, is busy and keeps focus
- [ ] A set `error` renders inside the dialog in a `role="alert"` region
- [ ] After an error, with pending cleared, Confirm emits `confirmed` again
- [ ] Storybook shows the pending and error states
- [ ] The spec covers both states and asserts zero axe violations
- [ ] `npm run check` passes

## Blocked by

- 01 — Button gets a busy state
- 02 — Confirm dialog: confirm and cancel
