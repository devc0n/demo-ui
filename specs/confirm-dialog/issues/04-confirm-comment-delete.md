---
title: 04 — Deleting a Comment asks for confirmation
labels: [ready-for-agent]
status: closed
created: 2026-12-23
---

Part of the [Confirm dialog](../../confirm-dialog.md) spec.

## What to build

The writer's Delete control on their own Comment opens a Confirm dialog instead of retracting at once. The Comments section holds one dialog instance and remembers which Comment is awaiting confirmation.

- **Copy:** "Delete comment?" / "This can't be undone." / destructive "Delete" / "Cancel" / "Deleting…".
- **Cancel:** the Comment is untouched and focus returns to its Delete control.
- **Confirm:** the dialog is pending while the DELETE is in flight. On success it closes, the Comment leaves the conversation, and focus moves to the Comments heading. On a refusal, the API's own words (or the existing fallback) show inside the dialog, and the writer can retry.
- **Cleanup:** the page-level retraction failure paragraph is removed.

## Acceptance criteria

- [ ] Pressing Delete opens the dialog with the copy above, and no DELETE is sent
- [ ] Cancelling sends no DELETE and leaves the Comment in place
- [ ] Confirming sends the DELETE for that Comment; on success the Comment is removed, the dialog closes and focus lands on the Comments heading
- [ ] A refused DELETE shows its message inside the dialog, and retry works
- [ ] The page-level retraction failure paragraph is gone
- [ ] Readers who did not write a Comment still see no delete control
- [ ] The screen spec fakes only the transport boundary and asserts zero axe violations
- [ ] `npm run check` passes

## Blocked by

- 03 — Confirm dialog: busy and error states
