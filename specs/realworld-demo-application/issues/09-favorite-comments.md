---
title: 09 — Engage: Favorite and Comment on an Article
labels: [ready-for-agent]
status: closed
created: 2026-12-20
---

Part of the [RealWorld demo application](../../realworld-demo-application.md) spec.

## What to build

A signed-in User can Favorite an Article and undo it, so their appreciation tracks what they read, and the Favorite count reflects it. A User can write a Comment on an Article to join the conversation. The Profile that wrote a Comment can delete it to retract what they said — while a reader who did not write a Comment sees no delete control over anyone else's, making tampering impossible rather than merely unlikely.

## Acceptance criteria

- [ ] A signed-in User can Favorite an Article and undo it; the count reflects the change
- [ ] A User can write a Comment and it appears on the Article
- [ ] The Comment's author Profile can delete their Comment
- [ ] No delete control is rendered for Comments the reader did not write
- [ ] Comment composition is a Signal Form
- [ ] Screen-level specs fake only the transport boundary, with fixtures typed by the generated contract shapes, and assert zero axe violations
- [ ] `npm run check` passes

## Blocked by

- 06 — Register, sign in, and keep a session
- 08 — Article detail: read a markdown body safely
