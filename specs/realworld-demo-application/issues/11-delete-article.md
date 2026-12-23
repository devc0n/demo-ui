---
title: 11 — Author deletes their own Article
labels: [ready-for-agent]
status: closed
created: 2026-12-20
---

Part of the [RealWorld demo application](../../realworld-demo-application.md) spec.

## What to build

The author Profile of an Article sees a delete control on the Article page and can retract their own work. A reader who is not the author sees no delete control — the capability is absent, not merely denied.

## Acceptance criteria

- [ ] A delete control is rendered on the Article page for the author Profile
- [ ] Deleting removes the Article
- [ ] No delete control is rendered for readers who are not the author
- [ ] Screen-level specs fake only the transport boundary and assert zero axe violations
- [ ] `npm run check` passes

## Blocked by

- 06 — Register, sign in, and keep a session
- 08 — Article detail: read a markdown body safely
