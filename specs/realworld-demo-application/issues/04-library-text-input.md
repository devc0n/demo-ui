---
title: 04 — Add a text Input atom to the library
labels: [ready-for-agent]
status: closed
created: 2026-12-20
---

Part of the [RealWorld demo application](../../realworld-demo-application.md) spec.

## What to build

The library grows its first app-driven primitive: a text Input atom — the control every form in the application needs, demanded by the sign-in and sign-up screens. It joins the library following every library convention: an Atom per atomic design, styled through Component-tier tokens so it stays retunable by editing tokens alone, a colocated spec asserting zero axe violations, a Storybook story, and a public-API export. The library's testing seams do not change.

## Acceptance criteria

- [ ] Input atom styled via Component-tier tokens; retunable by editing tokens alone
- [ ] Colocated spec asserts zero axe violations
- [ ] Storybook story present
- [ ] Exported from the library's public API
- [ ] `npm run check` passes, including the mutation floor on the new component

## Blocked by

- None (can start immediately)
