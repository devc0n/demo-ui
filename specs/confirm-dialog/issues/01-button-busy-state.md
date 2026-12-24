---
title: 01 — Button gets a busy state
labels: [ready-for-agent]
status: closed
created: 2026-12-23
---

Part of the [Confirm dialog](../../confirm-dialog.md) spec.

## What to build

A Button can be put in a busy state: activation by click or keyboard is ignored, it reports `aria-busy`, and it stays focusable. If it holds focus when it becomes busy, it keeps that focus. This is unlike `disabled`, which drops focus to the page. Storybook shows the state in both Themes.

## Acceptance criteria

- [ ] A busy Button ignores click and keyboard activation
- [ ] A busy Button exposes `aria-busy="true"` and keeps keyboard focus
- [ ] The existing `disabled` behaviour is unchanged
- [ ] Busy styling comes only from Design tokens; contrast verified by hand in both Themes
- [ ] A Storybook story shows the busy state
- [ ] The Button spec covers busy behaviour and asserts zero axe violations
- [ ] `npm run check` passes

## Blocked by

None (can start immediately)
