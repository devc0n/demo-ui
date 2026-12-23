---
title: 12 — Settings: update the account and log out
labels: [ready-for-agent]
status: closed
created: 2026-12-20
---

Part of the [RealWorld demo application](../../realworld-demo-application.md) spec.

## What to build

A User updates their account details from the settings page — credentials and public identity — so what others see on their Profile matches what they maintain. The same page is where a User ends their session: logout lives here, per the canonical RealWorld shape. Updated details are reflected on the Profile.

## Acceptance criteria

- [ ] The settings page updates account details (credentials and public identity) via a Signal Form
- [ ] Logout ends the session and the shell's navigation reflects it
- [ ] The settings area is guarded — it never renders without a session
- [ ] Updated details appear on the author's Profile
- [ ] Screen-level specs fake only the transport boundary and assert zero axe violations
- [ ] `npm run check` passes

## Blocked by

- 06 — Register, sign in, and keep a session
