---
title: 13 — Profile pages
labels: [ready-for-agent]
status: closed
created: 2026-12-20
---

Part of the [RealWorld demo application](../../realworld-demo-application.md) spec.

## What to build

A visitor views the Profile page of any user — the public face of an account, with bio and image — and can evaluate who they are reading. The page shows the Articles that Profile has written, their body of work, and the Articles they have favorited, what that person values. The Article lists reuse the home feed's list presentation; there is no second list design.

## Acceptance criteria

- [ ] A Profile page renders for any user, showing bio and image
- [ ] The Articles written by the Profile are listed and browsable
- [ ] The Articles a Profile has favorited are listed at the canonical favorites route
- [ ] The Article-list presentation is reused from the home feed — one list design, not two
- [ ] Screen-level specs fake only the transport boundary and assert zero axe violations
- [ ] `npm run check` passes

## Blocked by

- 06 — Register, sign in, and keep a session
- 07 — Home feed: Article list with Tag filter, pagination, Feed/Global tabs
