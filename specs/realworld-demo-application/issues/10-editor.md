---
title: 10 — Editor: create and revise Articles
labels: [ready-for-agent]
status: closed
created: 2026-12-20
---

Part of the [RealWorld demo application](../../realworld-demo-application.md) spec.

## What to build

A User writes a new Article in the editor and publishes it. The editor opens pre-filled when an existing Article is brought to it, so the author revises without retyping. Tags are assigned to the Article so readers find it by topic, and validation feedback on the fields means a broken Article is never submitted. Saved changes are reflected immediately wherever the Article appears — no stale UI outlives an edit.

## Acceptance criteria

- [ ] A User can write and publish a new Article
- [ ] The editor opens pre-filled for an existing Article
- [ ] Tags can be assigned to an Article
- [ ] Validation feedback appears on the fields as the author fills them
- [ ] Saved changes are reflected immediately where the Article appears
- [ ] The editor form is a Signal Form
- [ ] Screen-level specs fake only the transport boundary, with fixtures typed by the generated contract shapes, and assert zero axe violations
- [ ] `npm run check` passes

## Blocked by

- 05 — Add a Textarea atom to the library
- 06 — Register, sign in, and keep a session
