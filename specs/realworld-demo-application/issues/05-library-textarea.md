---
title: 05 — Add a Textarea atom to the library
labels: [ready-for-agent]
status: closed
created: 2026-12-20
---

Part of the [RealWorld demo application](../../realworld-demo-application.md) spec.

## What to build

The library grows a Textarea atom — the primitive the editor's markdown body needs, demanded by the article-writing screens. It follows the same conventions as the library's other Atoms: Component-tier tokens, a colocated spec asserting zero axe violations, a Storybook story, and a public-API export.

## Acceptance criteria

- [ ] Textarea atom styled via Component-tier tokens; retunable by editing tokens alone
- [ ] Colocated spec asserts zero axe violations
- [ ] Storybook story present
- [ ] Exported from the library's public API
- [ ] `npm run check` passes, including the mutation floor on the new component

## Blocked by

- None (can start immediately)
