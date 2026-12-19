# 02 — Strict TypeScript + template typecheck

**What to build:** The compiler rejects implicit `any`, unchecked nulls, unchecked index access, unused locals and parameters, and template binding errors. An agent gets these errors at commit time, and from `npm run check`.

**Blocked by:** 01 — Check skeleton + Prettier gate

**Status:** ready-for-agent

- [ ] `strict`, `strictTemplates`, `noUncheckedIndexedAccess`, `noUnusedLocals`, `noUnusedParameters` enabled; all existing strict flags kept; `exactOptionalPropertyTypes` left off on purpose
- [ ] The typecheck script goes through the Angular compiler so templates are checked (plain `tsc` doesn't check templates); falls back to a development library build if the compiler's no-emit mode doesn't work
- [ ] The typecheck runs in pre-commit and in `npm run check`
- [ ] The existing `DemoUi` component and spec pass
- [ ] Canary: a template binding to a non-existent property fails; an unchecked index access fails; both reverted
- [ ] Trivial: remove "Use strict type checking" from AGENTS.md (the compiler now enforces it)
