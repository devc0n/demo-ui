---
title: 08 — Article detail: read a markdown body safely
labels: [ready-for-agent]
status: closed
created: 2026-12-20
---

Part of the [RealWorld demo application](../../realworld-demo-application.md) spec.

## What to build

A reader opens an Article and reads its body rendered from markdown, so the author's formatting survives to the screen. Rendering is sanitized before insertion — a malicious Article body cannot execute scripts in the browser — proven by adversarial markdown fixtures. The page also shows the Article's author Profile with bio and image, and the community's reception via the Favorite count. Markdown rendering stays app-side; promoting it to a library component is deferred to the app-driven growth rule.

## Acceptance criteria

- [ ] Opening an Article renders its body from markdown
- [ ] Rendered markdown is sanitized; adversarial-markdown fixtures prove scripts do not execute
- [ ] The author Profile is shown with bio and image
- [ ] The Favorite count is displayed
- [ ] Rendering is app-side; no new library component in this ticket
- [ ] Screen-level specs fake only the transport boundary, with fixtures typed by the generated contract shapes, and assert zero axe violations
- [ ] `npm run check` passes

## Blocked by

- 06 — Register, sign in, and keep a session
