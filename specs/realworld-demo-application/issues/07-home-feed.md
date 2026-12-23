---
title: 07 — Home feed: Article list with Tag filter, pagination, Feed/Global tabs
labels: [ready-for-agent]
status: closed
created: 2026-12-20
---

Part of the [RealWorld demo application](../../realworld-demo-application.md) spec.

## What to build

The home page lists Articles so a visitor can discover content before having an account. Each list entry shows the Article's title, description, author Profile and Tags. The available Tags are visible, and a reader can filter the list by Tag to read within a topic they care about. Long lists stay usable through paginated navigation. A signed-in User can switch between the global list and their personal Feed — the Articles of the Profiles they follow.

## Acceptance criteria

- [ ] The home page lists Articles, each entry showing title, description, author Profile and Tags
- [ ] The Tag list is displayed and filtering the list by Tag works
- [ ] Paginated navigation over the list works and bounds the page size
- [ ] Signed-in Users can switch between the global list and their personal Feed
- [ ] Screen-level specs fake only the transport boundary, with fixtures typed by the generated contract shapes, and assert zero axe violations
- [ ] `npm run check` passes

## Blocked by

- 06 — Register, sign in, and keep a session
