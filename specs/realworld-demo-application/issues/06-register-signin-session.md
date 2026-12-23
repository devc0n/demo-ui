---
title: 06 — Register, sign in, and keep a session
labels: [ready-for-agent]
status: closed
created: 2026-12-20
---

Part of the [RealWorld demo application](../../realworld-demo-application.md) spec.

## What to build

A visitor registers an account and becomes a User; a visitor signs in with credentials; a signed-in User's session survives page reloads. Registration and sign-in are Signal Forms with validation feedback, and failures — taken username or email, wrong password — surface clear mapped messages. All HTTP travels through one hand-written typed transport boundary that injects the JWT and maps errors (ADR 0002); the JWT is stored per the spec and handled only at that boundary. The shell's navigation reflects authentication state, and authenticated-only areas are guarded at the router. `@angular/forms` is installed here, at first need.

## Acceptance criteria

- [ ] A visitor can register, becoming a User, and lands signed in
- [ ] A visitor can sign in with valid credentials
- [ ] Registration and sign-in are Signal Forms with per-field validation feedback
- [ ] Failure cases (taken username/email, wrong password) show mapped, human-readable feedback
- [ ] The session survives page reloads
- [ ] A single typed transport boundary carries JWT injection and error mapping; no other call site speaks HTTP
- [ ] Authenticated-only routes are guarded at the router
- [ ] The shell's navigation reflects authentication state
- [ ] Screen-level specs fake only the transport boundary, with fixtures typed by the generated contract shapes, and assert zero axe violations
- [ ] `npm run check` passes

## Blocked by

- 01 — Vendor the RealWorld OpenAPI contract
- 02 — Scaffold the realworld-demo application project
- 03 — App shell: header navigation and Theme toggle
- 04 — Add a text Input atom to the library
