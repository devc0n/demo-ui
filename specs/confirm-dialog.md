---
title: Confirm dialog before destructive actions
labels: [ready-for-agent]
status: open
created: 2026-12-23
---

## Problem Statement

In the RealWorld demo application, pressing Delete on a Comment or an Article retracts it immediately. A single misclick destroys work the writer cannot get back, and there is no moment to reconsider. The component library has no primitive for interrupting the page to ask "do you want this to happen?", so the app has nothing to compose such a moment from.

## Solution

Add a **Confirm dialog** **Molecule** to the library: a dialog that asks whether an action should go ahead and resolves as either a confirmation or a cancellation. It is configurable from the consuming app with sensible defaults — labels, the confirm surface **Variant**, whether a backdrop click cancels — and it carries the busy and failure states of an action that takes time. The app's Comment delete and Article delete both open a Confirm dialog before anything is retracted.

## User Stories

1. As a Comment writer, I want pressing Delete to ask me to confirm, so that a misclick does not retract my Comment.
2. As an Article author, I want pressing Delete to ask me to confirm, so that a misclick does not retract my Article.
3. As a writer, I want the dialog to state what will be deleted and that it cannot be undone, so that I understand the consequence before I choose.
4. As a writer, I want the confirm control to read "Delete" in the destructive **Variant**, so that the dangerous choice is unmistakable.
5. As a writer, I want a Cancel control, so that I can back out explicitly.
6. As a writer, I want clicking outside the dialog to cancel, so that dismissing it feels natural.
7. As a writer, I want pressing Escape to cancel, so that I can back out from the keyboard.
8. As a keyboard user, I want focus to start on Cancel, so that pressing Enter by reflex never destroys anything.
9. As a keyboard user, I want focus to stay inside the dialog while it is open, so that I cannot tab into the page behind it.
10. As a keyboard user, I want focus to return to the Delete control after I cancel, so that I keep my place on the page.
11. As a screen reader user, I want the dialog announced as an alert dialog with its heading as its name and its message as its description, so that I know what I am being asked.
12. As a writer, I want the confirm control to show "Deleting…" while the request is in flight, so that I know my choice is being acted on.
13. As a writer, I want the dialog to stay open and refuse to be dismissed while the request is in flight, so that I always see whether the deletion succeeded.
14. As a keyboard user, I want the busy confirm control to keep focus, so that my focus is not lost to the page while I wait.
15. As a writer, I want a refused deletion to explain itself inside the dialog, so that I see the API's reason where I made the choice.
16. As a screen reader user, I want that failure announced, so that I learn of it without hunting for it.
17. As a writer, I want to retry from the same dialog after a failure, so that a transient error costs me one more click, not the whole flow.
18. As a Comment writer, I want the dialog to close and the Comment to disappear once deletion succeeds, so that the conversation reflects my choice.
19. As a keyboard user, I want focus to land on the Comments heading after my Comment is deleted, so that focus is not lost when its Delete control vanishes.
20. As an Article author, I want to land on the home page once my Article is deleted, as today.
21. As an app developer, I want to drive the dialog declaratively with a two-way open binding and confirmed/cancelled events, so that it composes like every other library component.
22. As an app developer, I want heading, confirm label, cancel label, pending label and confirm **Variant** as inputs with defaults, so that I set only what differs from the common case.
23. As an app developer, I want to disable backdrop-click cancellation, so that a dialog where an accidental dismissal is costly can require an explicit choice.
24. As an app developer, I want to project the dialog's message as content, so that I can phrase it per use.
25. As an app developer, I want to tell the dialog it is pending and hand it an error message, so that the app keeps ownership of the request and its error mapping.
26. As an app developer, I want confirmation never to close the dialog by itself, so that I close it only when the action has actually succeeded.
27. As a designer, I want the dialog surface and backdrop styled only through **Design tokens**, so that it re-skins with the **Theme** like every other component.
28. As a library consumer, I want the Confirm dialog in Storybook with its states, so that I can see and try it before using it.

## Implementation Decisions

- **Confirm dialog** is a purpose-built **Molecule** composing **Button** **Atoms**, not a general-purpose dialog shell. A generic Dialog is out of scope until a second use demands it.
- It is built on the native `<dialog>` element opened with `showModal()`. Inertness of the page behind it, focus containment, Escape handling, the backdrop and focus return on close all come from the platform.
- The role is always `alertdialog`, labelled by the heading and described by the projected message. Initial focus always goes to Cancel. Neither is configurable.
- Public interface:
  - `open`: two-way `model()` boolean, default closed.
  - `heading`: required.
  - Projected content: the message.
  - `confirmLabel` (default "Confirm"), `cancelLabel` (default "Cancel"), `pendingLabel` (default "Working…").
  - `confirmVariant`: the shared **Variant** set, default `default`.
  - `closeOnBackdrop`: default `true`.
  - `pending`: default `false`. `error`: string or null, default null.
  - Outputs: `confirmed` and `cancelled`.
- Escape and Cancel always cancel and cannot be disabled (WAI-ARIA APG, WCAG AA). Only the backdrop is optional. There is no close (×) control.
- Every dismissal without confirming sets `open` to false and emits `cancelled`. Confirming only emits `confirmed`. The consumer closes the dialog on success.
- While `pending` is true, all dismissals are ignored, and Confirm shows `pendingLabel` in the busy state.
- When `error` is set, it renders inside the dialog in a `role="alert"` region, and Confirm accepts another press (retry). The consumer clears `error` when it reopens the dialog or retries.
- **Button** gains a busy state that blocks activation without the native `disabled` attribute, so a focused Button keeps focus. It exposes `aria-busy` and stays a keyboard focus stop.
- In the app, the Comments section holds a single Confirm dialog instance and a signal naming the Comment awaiting confirmation. The Article page holds its own instance.
- App copy:
  - Comment: "Delete comment?" / "This can't be undone." / "Delete" (destructive) / "Cancel" / "Deleting…".
  - Article: "Delete article?", same remaining copy.
- After a Comment is deleted, focus moves to the Comments heading, made programmatically focusable. After an Article is deleted, the existing navigation home stands.
- The page-level retraction failure paragraphs for Comments and Articles are removed. Failure now speaks inside the dialog, still using the API's own words with the existing fallbacks.
- The dialog is exported from the library's public API.

## Testing Decisions

- Tests assert external behaviour only:
  - what a consumer binds and observes: `open`, emitted events, rendered text, roles and attributes, focus
  - never internal signals or private methods.
- **Confirm dialog**: a spec drives it through a consumer test host that binds it the way the app will, following the Accordion spec's host pattern. It covers:
  - every dismissal path and the backdrop toggle
  - initial focus
  - role, name and description
  - pending blocking and the pending label
  - the error alert and retry
  - zero axe violations
- **Button**: the existing spec gains busy-state coverage: activation ignored, `aria-busy` present, focus retained, zero axe violations.
- Screen specs for the Comments section and the Article page keep faking only the transport boundary, as ticket 09 and ticket 11 do. They cover:
  - delete → dialog → confirm or cancel
  - the DELETE reaching (or not reaching) the transport
  - in-dialog failure
  - focus landing
  - zero axe violations
- jsdom 31 does not implement `showModal()`/`close()`. The shared test setup gains a minimal stand-in that toggles `open` and fires `close`. Escape is exercised by dispatching the dialog's `cancel` event.
- jsdom cannot prove inertness of the page behind, focus containment or colour contrast. These are verified by hand in Storybook in both **Themes**.

## Out of Scope

- A general-purpose Dialog shell or other dialog kinds.
- An imperative/service API for opening dialogs.
- Configurable initial focus or role.
- Disabling Escape.
- A close (×) control.
- Aborting an in-flight request from the dialog.
- Vitest browser mode.

## Further Notes

- Child tickets live in `confirm-dialog/issues/`.
- `npm run check` must pass at every ticket.
