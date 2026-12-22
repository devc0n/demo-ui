---
title: 14 — Follow and unfollow Profiles
labels: [ready-for-agent]
status: closed
created: 2026-12-20
---

Part of the [RealWorld demo application](../../realworld-demo-application.md) spec.

## What to build

A User follows and unfollows another Profile from that Profile's page, so their personal Feed reflects the people they care about. Following state is visible and reversible on the Profile page.

## Acceptance criteria

- [ ] A follow control exists on the Profile page and reflects the current Following state
- [ ] Following and unfollowing update the state immediately
- [ ] The signed-in User's Feed reflects the Profiles they follow
- [ ] Screen-level specs fake only the transport boundary and assert zero axe violations
- [ ] `npm run check` passes

## Blocked by

- 06 — Register, sign in, and keep a session
- 13 — Profile pages
