---
title: 01 — Vendor the RealWorld OpenAPI contract
labels: [ready-for-agent]
status: closed
created: 2026-12-20
---

Part of the [RealWorld demo application](../../realworld-demo-application.md) spec.

## What to build

The RealWorld OpenAPI spec becomes the repository's single API contract, vendored in-repo. A generate script regenerates TypeScript **types only** from it — no generated client, per ADR 0002 — so every payload shape that later flows through the application is enforced at compile time. Generated code is a build product of the spec, never the other way around, and test fixtures written against these shapes fail at compile time if they drift from the contract.

## Acceptance criteria

- [ ] The RealWorld OpenAPI spec is vendored in-repo and identified as the single contract
- [ ] A script regenerates TypeScript types from the spec; types only, no runtime client (ADR 0002)
- [ ] The regeneration step is reproducible and its output is checked in
- [ ] The regenerated types compile under the workspace's strict settings
- [ ] `npm run check` passes

## Blocked by

- None (can start immediately)
