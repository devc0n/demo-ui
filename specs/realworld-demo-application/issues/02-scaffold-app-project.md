---
title: 02 — Scaffold the realworld-demo application project
labels: [ready-for-agent]
status: closed
created: 2026-12-20
---

Part of the [RealWorld demo application](../../realworld-demo-application.md) spec.

## What to build

A new Angular application project named `realworld-demo` exists in this workspace, beside the library project, and consumes the library the way a package consumer does — through its built artifact — so the demo exercises the shipped public API and Styles entry rather than a source shortcut. One command, `npm run dev`, builds the library and then serves the app; a placeholder screen boots against library components and Styles entry styling. The workspace's quality gates extend over the app automatically: typecheck, lint, tests, dead-code check and the mutation floor all account for the project and its new dependencies. `@angular/router` is installed here, as the first feature to need it.

## Acceptance criteria

- [ ] `realworld-demo` is an Angular application project in the workspace, importing the library via its built artifact
- [ ] `npm run dev` builds the library, then serves the application
- [ ] A placeholder screen renders using library components styled through the Styles entry
- [ ] Workspace gates cover the app project (typecheck, lint, knip, mutation); the dead-code check accounts for the app's dependencies
- [ ] `@angular/router` installed at first need
- [ ] `npm run check` passes

## Blocked by

- None (can start immediately)
