---
title: 03 — App shell: header navigation and Theme toggle
labels: [ready-for-agent]
status: closed
created: 2026-12-20
---

Part of the [RealWorld demo application](../../realworld-demo-application.md) spec.

## What to build

A persistent app shell: a header with navigation to the home list, sign-in and sign-up, plus a Theme toggle. Flipping the toggle switches dark mode via the Theme attribute, and every library component re-skins instantly — the demonstration of the Theme system end to end. The app's own styling is plain CSS written against the library's Design token tiers through the Styles entry: no RealWorld CSS, no second styling system (ADR 0001). Dark mode comes solely from Semantic-tier overrides behind the Theme attribute, never a second dark stylesheet. The toggle carries an accessible name, is keyboard-operable, and meets WCAG AA contrast verified by hand (jsdom cannot compute contrast).

## Acceptance criteria

- [ ] The shell renders header navigation covering home, sign in and sign up
- [ ] The Theme toggle switches light/dark and re-skins library components and app styling instantly
- [ ] Every colour, spacing, radius, shadow and motion value comes from the Design token tiers; zero RealWorld CSS in the repo
- [ ] Dark mode is expressed only as Semantic-tier overrides behind the Theme attribute
- [ ] The toggle is keyboard-operable with an accessible name
- [ ] A screen-level spec asserts zero axe violations
- [ ] Contrast verified by hand against WCAG AA

## Blocked by

- 02 — Scaffold the realworld-demo application project
