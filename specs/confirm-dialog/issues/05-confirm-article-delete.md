---
title: 05 — Deleting an Article asks for confirmation
labels: [ready-for-agent]
status: closed
created: 2026-12-23
---

Part of the [Confirm dialog](../../confirm-dialog.md) spec.

## What to build

The author's Delete control on the Article page opens a Confirm dialog instead of retracting at once.

- **Copy:** "Delete article?" / "This can't be undone." / destructive "Delete" / "Cancel" / "Deleting…".
- **Cancel:** the Article is untouched and focus returns to the Delete control.
- **Confirm:** the dialog is pending while the DELETE is in flight. On success the author lands home, as today. On a refusal, the API's own words (or the existing fallback) show inside the dialog, and the author can retry.
- **Cleanup:** the page-level delete failure paragraph is removed.

## Acceptance criteria

- [ ] Pressing Delete opens the dialog with the copy above, and no DELETE is sent
- [ ] Cancelling sends no DELETE and leaves the Article in place
- [ ] Confirming sends the DELETE; on success the app navigates home
- [ ] A refused DELETE shows its message inside the dialog, and retry works
- [ ] The page-level delete failure paragraph is gone
- [ ] Readers who are not the author still see no delete control
- [ ] The screen spec fakes only the transport boundary and asserts zero axe violations
- [ ] `npm run check` passes

## Blocked by

- 03 — Confirm dialog: busy and error states
